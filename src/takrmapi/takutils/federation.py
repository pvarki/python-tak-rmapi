"""Federation operations through TAK's REST controller and Ignite services."""

from __future__ import annotations

import asyncio
import re
import ssl
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any, cast
from urllib.parse import quote
from xml.etree import ElementTree  # nosec B405 -- TAK's local CoreConfig

import aiohttp
import filelock
from cryptography import x509
from cryptography.hazmat.primitives import hashes
from fastapi import HTTPException

from takrmapi import config

from .tak_rest_helpers import RestHelpers

if TYPE_CHECKING:
    from takrmapi.api.federation_schemas import FederationDirection, FederationRequest, TrustDirection

MAX_CA_BYTES = 1024 * 1024
PEER_GROUPS: dict[FederationDirection, str] = {"INBOUND": "inboundGroup", "OUTBOUND": "outboundGroup"}
CORE_CONFIG_NS = "{http://bbn.com/marti/xml/config}"


def intermediate_fingerprint(pem: bytes) -> str:
    """Require exactly one current intermediate CA before any TAK mutation."""
    if len(pem) >= MAX_CA_BYTES or not re.fullmatch(
        rb"\s*-----BEGIN CERTIFICATE-----\s+[A-Za-z0-9+/=\r\n]+-----END CERTIFICATE-----\s*", pem
    ):
        raise ValueError("Expected exactly one PEM certificate smaller than 1 MiB")
    cert = x509.load_pem_x509_certificate(pem)
    now = datetime.now(UTC)
    if not cert.not_valid_before_utc <= now < cert.not_valid_after_utc:
        raise ValueError("CA certificate is not currently valid")
    if cert.subject == cert.issuer:
        raise ValueError("Expected an intermediate CA, not a root")
    try:
        if not cert.extensions.get_extension_for_class(x509.BasicConstraints).value.ca:
            raise ValueError("Certificate is not a CA")
    except x509.ExtensionNotFound as exc:
        raise ValueError("Missing CA basic constraints") from exc
    try:
        if not cert.extensions.get_extension_for_class(x509.KeyUsage).value.key_cert_sign:
            raise ValueError("CA key usage does not permit certificate signing")
    except x509.ExtensionNotFound:
        pass
    return cert.fingerprint(hashes.SHA256()).hex(":").upper()


async def download_intermediate(remote_base: str) -> bytes:
    """Use public HTTPS trust without local credentials, cookies or redirects."""
    async with (
        aiohttp.ClientSession(
            timeout=aiohttp.ClientTimeout(total=5), cookie_jar=aiohttp.DummyCookieJar(), trust_env=False
        ) as session,
        session.get(
            f"https://{remote_base}/ca/public/intermediate_ca.pem",
            ssl=ssl.create_default_context(),
            allow_redirects=False,
        ) as response,
    ):
        if response.status != 200:
            raise ValueError("Remote CA download did not return HTTP 200")
        pem = bytearray()
        async for chunk in response.content.iter_chunked(65536):
            pem.extend(chunk)
            if len(pem) >= MAX_CA_BYTES:
                raise ValueError("Remote CA certificate exceeds size limit")
        return bytes(pem)


# The lock lives on the shared TAK volume, so all service workers serialize writes.
OPERATION_SECONDS = 20
LOCK_SECONDS = 3


class FederationOperation:
    """One bounded, retryable local configuration operation."""

    def __init__(self, peer: FederationRequest) -> None:
        self.peer = peer
        self.rest = RestHelpers()
        self.stage = "fetch_ca"
        self.may_have_changed = False

    def error(self, status: int, code: str, message: str) -> HTTPException:
        """Only return public, fixed error messages."""
        return HTTPException(
            status_code=status,
            detail={"code": code, "stage": self.stage, "message": message, "may_have_changed": self.may_have_changed},
        )

    async def run(self, *, outgoing: bool = False, direction: TrustDirection = "BOTH") -> dict[str, Any]:
        """Include download, lock wait and all TAK requests in one deadline."""
        try:
            async with asyncio.timeout(OPERATION_SECONDS):
                pem = await download_intermediate(self.peer.remote_base)
                fingerprint = intermediate_fingerprint(pem)
                self.stage = "verify"
                lock = filelock.FileLock(config.TAK_CERTS_FOLDER / "federation.lock")
                until = asyncio.get_running_loop().time() + LOCK_SECONDS
                while True:
                    try:
                        # Nonblocking attempts keep cancellation and the event loop responsive.
                        lock.acquire(timeout=0)
                        break
                    except filelock.Timeout:
                        if asyncio.get_running_loop().time() >= until:
                            raise self.error(
                                503, "federation_busy", "Another federation operation holds the lock"
                            ) from None
                        await asyncio.sleep(0.05)
                try:
                    if outgoing:
                        return await self.outgoing(fingerprint)
                    return await self.trust(pem, fingerprint, direction)
                finally:
                    lock.release()
        except TimeoutError as exc:
            raise self.error(504, "federation_timeout", "Federation operation timed out") from exc
        except aiohttp.ClientResponseError as exc:
            if exc.status == 409:
                raise self.error(409, "tak_conflict", "TAK rejected a conflicting configuration") from exc
            raise self.error(502, "tak_error", "TAK request failed") from exc
        except (aiohttp.ClientError, ValueError, x509.DuplicateExtension) as exc:
            raise self.error(502, "federation_upstream_error", "Invalid CA or unexpected upstream response") from exc
        except OSError as exc:
            raise self.error(503, "federation_unavailable", "Local federation resources unavailable") from exc

    async def records(self, path: str) -> list[dict[str, Any]]:
        """Reject malformed lists before deciding whether a write is needed."""
        data = await self.rest.federation_request("GET", path)
        if not isinstance(data, list) or any(not isinstance(item, dict) for item in data):
            raise ValueError("Expected a TAK record list")
        return cast(list[dict[str, Any]], data)

    async def has_ca(self, fingerprint: str) -> bool:
        """Match DER fingerprint, never the certificate name."""
        records = await self.records("federatecertificates")
        if any(not isinstance(item.get("fingerPrint"), str) for item in records):
            raise ValueError("Missing CA fingerprint")
        return any(item["fingerPrint"] == fingerprint for item in records)

    async def directions(self, fingerprint: str) -> set[FederationDirection]:
        """BOTH is stored as separate INBOUND and OUTBOUND associations."""
        records = await self.records(f"federatecagroups/{fingerprint}")
        if any(
            item.get("caId") != fingerprint
            or not isinstance(item.get("group"), str)
            or item.get("direction") not in ("INBOUND", "OUTBOUND")
            for item in records
        ):
            raise ValueError("Malformed CA group association")
        return {item["direction"] for item in records if item["group"] == "default"}

    async def allowed_directions(
        self, fingerprint: str, requested: set[FederationDirection]
    ) -> set[FederationDirection]:
        """Preserve any existing grant outside the request and report the conflict."""
        observed = await self.directions(fingerprint)
        if observed - requested:
            raise self.error(409, "groups_conflict", "CA has a default group direction outside the request")
        return observed

    async def read_core_config(self) -> ElementTree.ElementTree[ElementTree.Element[str]]:
        """Reopen the local file once if TAK is in the middle of saving it."""
        path = config.TAKCL_CORECONFIG_PATH
        canonical = path.with_name("CoreConfig_config.xml")
        try:
            if path.name == "CoreConfig.xml" and canonical.exists():
                path = canonical
            try:
                return await asyncio.to_thread(ElementTree.parse, path)  # nosec B314
            except ElementTree.ParseError:
                await asyncio.sleep(0.05)
                return await asyncio.to_thread(ElementTree.parse, path)  # nosec B314
        except (OSError, ElementTree.ParseError, LookupError):
            raise self.error(502, "peer_readback_failed", "Cannot read local TAK federation configuration") from None

    async def check_peer_groups(self, pem: bytes, requested: set[FederationDirection]) -> None:
        """Check TAK's certificate-derived peer record without changing its settings."""
        records = await self.records("federates")
        if any(not isinstance(item.get("name"), str) for item in records):
            raise ValueError("Malformed TAK federate name")
        host = f"tak.{self.peer.hostname}"
        candidates = [item for item in records if item["name"].partition(":")[0].lower() == host]
        if not candidates:
            return
        # Deploy App issues the TAK leaf directly from this intermediate.
        # TAK v2 names records using the leaf CN and issuer CN, and keys them by leaf fingerprint.
        issuer_names = x509.load_pem_x509_certificate(pem).subject.get_attributes_for_oid(x509.NameOID.COMMON_NAME)
        details = candidates[0]
        if (
            len(candidates) != 1
            or len(issuer_names) != 1
            or details["name"].partition(":")[2] != issuer_names[0].value
            or details.get("tokenFederate") is not False
        ):
            raise self.error(409, "peer_identity_conflict", "Cannot establish the existing federate's identity")
        identifier = details.get("id")
        if not isinstance(identifier, str) or not re.fullmatch(r"[0-9A-F]{2}(?::[0-9A-F]{2}){31}", identifier):
            raise ValueError("Malformed federate certificate fingerprint")
        # Marti reports live groups but collapses names. Saved identities expose duplicates after rotation.
        tree = await self.read_core_config()
        federation = tree.find(f"{CORE_CONFIG_NS}federation")
        if federation is None:
            raise self.error(502, "peer_readback_failed", "Missing local TAK federation configuration")
        persisted = [
            (item.get("id"), item.get("name"))
            for item in federation.findall(f"{CORE_CONFIG_NS}federate")
            if item.get("name", "").partition(":")[0].lower() == host
        ]
        # A newly created live record can precede its first save.
        if persisted and persisted != [(identifier, details["name"])]:
            raise self.error(
                409, "peer_identity_conflict", "Saved TAK federate identity conflicts with live configuration"
            )
        if details.get("federatedGroupMapping") is not False:
            raise self.error(409, "peer_groups_conflict", "Existing federate has group mapping enabled or unverified")
        observed = set()
        for direction, field in PEER_GROUPS.items():
            groups = details.get(field)
            if not isinstance(groups, list) or not all(isinstance(group, str) for group in groups):
                raise ValueError("Malformed federate groups")
            if "default" in groups:
                observed.add(direction)
        if observed != requested:
            raise self.error(409, "peer_groups_conflict", "Existing federate has different default group directions")

    async def trust(self, pem: bytes, fingerprint: str, direction: TrustDirection) -> dict[str, Any]:
        """Add only missing trust and group directions, then verify visible state."""
        requested = set(PEER_GROUPS) if direction == "BOTH" else {direction}
        installed = await self.has_ca(fingerprint)
        self.stage = "groups"
        # CA group associations live in CoreConfig and can outlast the truststore entry.
        current = await self.allowed_directions(fingerprint, requested)
        await self.check_peer_groups(pem, requested)
        if not installed:
            self.stage = "upload_ca"
            self.may_have_changed = True
            await self.rest.federation_request("POST", "federatecertificates", pem=pem)
            self.stage = "verify"
            if not await self.has_ca(fingerprint):
                raise self.error(502, "ca_readback_failed", "CA was not visible after upload")
            current = await self.allowed_directions(fingerprint, requested)
        self.stage = "groups"
        missing = requested - current
        if missing:
            self.may_have_changed = True
            await self.rest.federation_request(
                "POST",
                "federatecagroups",
                body={
                    "caId": fingerprint,
                    "group": "default",
                    "direction": "BOTH" if len(missing) == 2 else next(iter(missing)),
                },
            )
        self.stage = "verify"
        observed = await self.allowed_directions(fingerprint, requested)
        if observed != requested:
            raise self.error(502, "groups_readback_failed", "CA groups were not visible after update")
        await self.check_peer_groups(pem, requested)
        return {
            "remote_base": self.peer.remote_base,
            "changed": not installed or bool(missing),
            "ca_fingerprint": fingerprint,
            "directions": tuple(member for member in PEER_GROUPS if member in observed),
        }

    async def outgoing(self, fingerprint: str) -> dict[str, Any]:
        """Require trust first; preserve equivalent or conflicting admin configuration."""
        if not await self.has_ca(fingerprint) or not await self.directions(fingerprint):
            raise self.error(
                409, "trust_required", "Configure the remote CA and at least one default group direction first"
            )
        self.stage = "outgoing"
        expected = {
            "address": f"tak.{self.peer.hostname}",
            "port": 9001,
            "enabled": True,
            "protocolVersion": 2,
            "reconnectInterval": 30,
            "unlimitedRetries": True,
            "tls": True,
            "useToken": False,
        }
        definitions = await self.records("outgoingconnections")
        if any(
            not isinstance(item.get("displayName"), str)
            or not isinstance(item.get("address"), str)
            or type(item.get("port")) is not int
            for item in definitions
        ):
            raise ValueError("Malformed outgoing definition")
        matches = [
            item
            for item in definitions
            if item["displayName"] == self.peer.display_name
            or (item["address"].lower() == expected["address"] and item["port"] == 9001)
        ]
        if len(matches) > 1:
            raise self.error(409, "outgoing_conflict", "Multiple outgoing definitions match the peer")
        name = matches[0]["displayName"] if matches else self.peer.display_name
        if not re.fullmatch(r"[A-Za-z0-9_\s]{1,30}", name):
            raise ValueError("Invalid outgoing display name")
        if matches and not self.equivalent(matches[0], expected):
            raise self.error(
                409, "outgoing_conflict", "Existing outgoing configuration conflicts with requested settings"
            )
        if not matches:
            self.may_have_changed = True
            await self.rest.federation_request("POST", "outgoingconnections", body={"displayName": name, **expected})
        self.stage = "verify"
        definition = await self.rest.federation_request("GET", f"outgoingconnections/{quote(name, safe='')}")
        if (
            not isinstance(definition, dict)
            or definition.get("displayName") != name
            or not self.equivalent(definition, expected)
        ):
            raise self.error(502, "outgoing_readback_failed", "Outgoing settings were not visible after configuration")
        status = await self.rest.federation_request("GET", f"outgoingconnectionstatus/{quote(name, safe='')}")
        if status is not None and not isinstance(status, dict):
            raise ValueError("Malformed outgoing connection status")
        value = status.get("connectionStatusValue") if status else None
        if value is not None and not isinstance(value, str):
            raise ValueError("Malformed connection status value")
        return {
            "remote_base": self.peer.remote_base,
            "changed": not matches,
            "display_name": name,
            "address": expected["address"],
            "connection_status": value,
        }

    @staticmethod
    def equivalent(definition: dict[str, Any], expected: dict[str, Any]) -> bool:
        """Use strict types so malformed settings cannot pass as verified configuration."""
        return all(
            type(definition.get(key)) is type(value)
            and (definition[key].lower() == value if key == "address" else definition[key] == value)
            for key, value in expected.items()
        )

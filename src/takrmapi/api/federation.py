"""Internal federation requests: only RMAPI itself may call these routes."""

import logging
from typing import Any
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Request
from libpvarki.middleware import MTLSHeader

from takrmapi import config
from takrmapi.takutils.federation import FederationOperation

from .federation_schemas import (
    FederationOutgoingResponse,
    FederationRequest,
    FederationTrustRequest,
    FederationTrustResponse,
    TrustDirection,
)
from .usercrud import comes_from_rm

LOGGER = logging.getLogger(__name__)
router = APIRouter(dependencies=[Depends(MTLSHeader(auto_error=True))])


def check_local_peer(peer: FederationRequest) -> None:
    """Manifest identity, rather than the request Host header, prevents self-federation."""
    local = urlsplit(config.load_manifest()["rasenmaeher"]["init"]["base_uri"]).hostname
    if local is None:
        raise HTTPException(
            status_code=503,
            detail={
                "code": "local_identity_unavailable",
                "stage": "authorize",
                "message": "Local deployment identity unavailable",
                "may_have_changed": False,
            },
        )
    if peer.hostname == local.lower():
        raise HTTPException(
            status_code=422,
            detail={
                "code": "self_federation",
                "stage": "authorize",
                "message": "Cannot federate with the local deployment",
                "may_have_changed": False,
            },
        )


async def run_federation(
    peer: FederationRequest, request: Request, *, outgoing: bool = False, direction: TrustDirection = "BOTH"
) -> dict[str, Any]:
    """Audit the result of each authenticated federation operation."""
    action = "outgoing" if outgoing else "trust"
    direction_suffix = "" if outgoing else f" direction={direction}"
    stage = "authorize"
    operation = None
    try:
        comes_from_rm(request)
        check_local_peer(peer)
        operation = FederationOperation(peer)
        stage = "fetch_ca"
        result = await operation.run(outgoing=outgoing, direction=direction)
    except HTTPException as exc:
        if isinstance(exc.detail, dict):
            stage = exc.detail.get("stage", stage)
        LOGGER.audit(  # type: ignore[attr-defined]
            "Federation action=%s peer=%s result=failed status=%s stage=%s%s",
            action,
            peer.remote_base,
            exc.status_code,
            stage,
            direction_suffix,
        )
        raise
    except Exception:
        LOGGER.audit(  # type: ignore[attr-defined]
            "Federation action=%s peer=%s result=failed status=500 stage=%s%s",
            action,
            peer.remote_base,
            operation.stage if operation else stage,
            direction_suffix,
        )
        raise
    LOGGER.audit(  # type: ignore[attr-defined]
        "Federation action=%s peer=%s result=success changed=%s%s",
        action,
        peer.remote_base,
        result["changed"],
        direction_suffix,
    )
    return result


@router.post("/trust")
async def trust(peer: FederationTrustRequest, request: Request) -> FederationTrustResponse:
    """Ensure the remote intermediate CA and default groups exist locally."""
    return FederationTrustResponse(**await run_federation(peer, request, direction=peer.direction))


@router.post("/outgoing")
async def outgoing(peer: FederationRequest, request: Request) -> FederationOutgoingResponse:
    """Ensure one local outgoing connection; the caller selects the initiating server."""
    return FederationOutgoingResponse(**await run_federation(peer, request, outgoing=True))

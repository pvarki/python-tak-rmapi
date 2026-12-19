"""Helper functions to manage tak data packages"""

import base64
import binascii
import hashlib
from typing import List, Any, Dict, ClassVar
import logging
from dataclasses import dataclass, field
from pathlib import Path
import tempfile
import asyncio
import os
import re
import shutil
import zipfile
from fastapi import HTTPException
from jinja2 import Template

from libpvarki.mtlshelp.pkcs12 import convert_pem_to_pkcs12
from takrmapi import config
from takrmapi.takutils.env_helpers import env_float
from takrmapi.takutils.pkcs12_helpers import load_ca_certificates, serialize_java_ca_truststore
from takrmapi.takutils.tak_helpers import UserCRUD, Helpers
from takrmapi.takutils.tak_pkg_vars import TAKDataPackagePathVars, TAKViteAssetVars, UserTAKTemplateVars


LOGGER = logging.getLogger(__name__)
KEYPAIR_TIMEOUT = env_float("TAK_RMAPI_KEYPAIR_TIMEOUT", 5.0, max_value=600.0)
# Matches both the deployment prefixed and the legacy unprefixed CA bundle name
CA_P12_RE = re.compile(r"[\w.\-/]*rasenmaeher_ca-public\.p12")
# Same for the users own certificate, the callsign is the part we can count on
CLIENT_P12_RE_TPL = r"[\w.\-/]*{}\.p12"
ZIP_ENTRY_RE = re.compile(r'zipEntry="([^"]+)"')


@dataclass
class TAKPkgVars:
    """TAK datapackage variables"""

    package_default_path: Path
    package_extra_path: Path
    is_mission_package: bool
    zip_complete: bool
    zip_path: Path
    zip_tmp_folder: Path
    template_file_render_str: str


def _get_secret_key_from_environ(key_descriptor: str = "KEY") -> bytes:
    """Fetch the secret key from the environment variable."""

    from_env = os.environ.get("TAKRMAPI_SECRET_KEY", "")
    try:
        key_candidate = base64.b64decode(from_env.encode("ascii"))
    except (TypeError, binascii.Error) as e:
        raise RuntimeError("TAKRMAPI_SECRET_KEY is not valid base64 encoded string.") from e

    if len(key_candidate) < 32:
        raise RuntimeError("TAKRMAPI_SECRET_KEY is too short. It should be at least 32 bytes long.")

    sha256 = hashlib.sha256()
    sha256.update(key_candidate)
    sha256.update(key_descriptor.encode("ascii"))
    return sha256.digest()


def resolve_package_member(root: Path, relative: Path) -> Path:
    """Resolve a file beneath an operator-controlled template directory."""
    try:
        base = root.resolve()
        if relative.is_absolute() or ".." in relative.parts or not relative.parts:
            raise ValueError
        candidate = (base / relative).resolve()
        if candidate == base or not candidate.is_relative_to(base):
            raise ValueError
        return candidate
    except (OSError, RuntimeError, ValueError):
        raise HTTPException(status_code=404, detail="Package path not found") from None


def package_zip_order(folder: Path) -> List[Path]:
    """Entries of a package folder: the directories, then the files the manifest lists in its order, the rest sorted.

    The directories come first and parents before their children, as shutil.make_archive writes them.
    Some clients read the zip in order instead of following the manifest: TAKX takes only the first
    .pref entry, so the certificates and server.pref must come before any other preferences.
    """
    entries = sorted(path.relative_to(folder) for path in folder.rglob("*"))
    directories = [path for path in entries if (folder / path).is_dir()]
    files = [path for path in entries if (folder / path).is_file()]
    manifest = folder / "MANIFEST" / "manifest.xml"
    listed = ZIP_ENTRY_RE.findall(manifest.read_text(encoding="utf-8")) if manifest.is_file() else []
    rank = {Path(entry): index for index, entry in enumerate(dict.fromkeys(listed))}
    return directories + sorted(files, key=lambda path: (rank.get(path, len(rank)), path.as_posix()))


def write_package_zip(folder: Path, target: Path) -> None:
    """Zip the package folder into target with the entries shutil.make_archive writes, in package_zip_order"""
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as package:
        for relative in package_zip_order(folder):
            package.write(folder / relative, relative.as_posix())


@dataclass
class TAKDataPackage:
    """TAK Datapackage helper"""

    template_path: Path
    template_type: str

    _pkgvars: TAKPkgVars = field(init=False)
    _ephemeral_aes_key: ClassVar[bytes] = b""
    _ephemeral_hmac_key: ClassVar[bytes] = b""

    # TODO savolaiset muuttujat
    # _zip_path: Path = field(init=False)
    # _zip_tmp_folder: Path = field(init=False)

    def __post_init__(self) -> None:
        """Template variables post init"""

        match self.template_type:
            case "client":
                __package_default_path = Path(TAKDataPackagePathVars.client_pkg_default_folder) / self.template_path
                __package_extra_path = Path(TAKDataPackagePathVars.client_pkg_extra_folder) / self.template_path
                __is_mission_package = False
            case "environment":
                __package_default_path = Path(TAKDataPackagePathVars.env_pkg_default_folder) / self.template_path
                __package_extra_path = Path(TAKDataPackagePathVars.env_pkg_extra_folder) / self.template_path
                __is_mission_package = False
            case "mission":
                __package_default_path = Path(TAKDataPackagePathVars.missionpkg_default_folder) / self.template_path
                __package_extra_path = Path(TAKDataPackagePathVars.missionpkg_extra_folder) / self.template_path
                __is_mission_package = True
            case "vite":
                __package_default_path = Path(TAKViteAssetVars.vite_asset_default_folder) / self.template_path
                __package_extra_path = Path("not-used-in-vite")
                __is_mission_package = False

        self._pkgvars = TAKPkgVars(
            package_default_path=__package_default_path,
            package_extra_path=__package_extra_path,
            is_mission_package=__is_mission_package,
            zip_complete=False,
            zip_path=Path("na"),
            zip_tmp_folder=Path("na"),
            template_file_render_str="",
        )

    @classmethod
    def get_ephemeral_aes_key(cls) -> bytes:
        """Return key for ephemeral file requests"""
        if not cls._ephemeral_aes_key:
            cls._ephemeral_aes_key = _get_secret_key_from_environ("AESKEY")

        return cls._ephemeral_aes_key

    @classmethod
    def get_ephemeral_hmac_key(cls) -> bytes:
        """Return key for ephemeral file requests"""
        if not cls._ephemeral_hmac_key:
            cls._ephemeral_hmac_key = _get_secret_key_from_environ("HMACKEY")

        return cls._ephemeral_hmac_key

    @property
    def is_folder(self) -> bool:
        """Check if package is folder"""
        if self.default_path_found and self.extra_path_found:
            if self._pkgvars.package_default_path.is_dir() != self._pkgvars.package_extra_path.is_dir():
                raise ValueError(
                    "Mismatch in package paths! Both default and extra path should either be file or folder! {}".format(
                        self.template_path
                    )
                )

        if self._pkgvars.package_default_path.is_dir() or self._pkgvars.package_extra_path.is_dir():
            return True

        return False

    @property
    def path_found(self) -> bool:
        """Check if datapackage source folder is found"""
        if self.default_path_found or self.extra_path_found:
            return True
        return False

    @property
    def default_path_found(self) -> bool:
        """Data package default path is found"""
        return self._pkgvars.package_default_path.exists()

    @property
    def extra_path_found(self) -> bool:
        """Data package extra/override path is found"""
        if self._pkgvars.package_extra_path == self._pkgvars.package_default_path:
            return False
        return self._pkgvars.package_extra_path.exists()

    @property
    def default_path(self) -> Path:
        """Return default datapackage path"""
        return self._pkgvars.package_default_path

    @property
    def extra_path(self) -> Path:
        """Return data package extra/override path"""
        return self._pkgvars.package_extra_path

    @property
    def get_package_files(self) -> Dict[str, Path]:
        """Return combined default+extra file list. Content from extra overrides default"""
        files = {}
        for folder in dict.fromkeys((self.default_path, self.extra_path)):
            for parent, directories, names in os.walk(folder):
                for name in directories:
                    # os.walk skips directory symlinks. Reject links leaving the package.
                    entry = Path(parent) / name
                    if entry.is_symlink():
                        resolve_package_member(folder, entry.relative_to(folder))
                for name in names:
                    relative = (Path(parent) / name).relative_to(folder)
                    source = resolve_package_member(folder, relative)
                    if not source.is_file():
                        raise HTTPException(status_code=404, detail="Package file not found")
                    files[str(relative)] = source
        return files

    @property
    def is_mission_package(self) -> bool:
        """Is mission"""
        return self._pkgvars.is_mission_package

    @property
    def package_name(self) -> str:
        """Return local package name"""
        if self.default_path_found:
            return self._pkgvars.package_default_path.name
        return self._pkgvars.package_extra_path.name

    @property
    def package_single_file_path(self) -> Path:
        """Return single file package path"""
        # "Extra" file overrides the default if found
        if self.extra_path_found:
            return self.extra_path
        return self.default_path

    @property
    def package_upload_src_file(self) -> Path:
        """Return package zip path or single file path"""
        if self._pkgvars.zip_complete:
            return self._pkgvars.zip_path
        # "Extra" file overrides the default if found
        if self.extra_path_found:
            return self.extra_path
        return self.default_path

    @property
    def package_upload_dst_fname(self) -> str:
        """Return package name that should be in destination"""
        if self.is_template_file:
            return self.template_path.name.replace(".tpl", "")

        if self.is_folder:
            return self.template_path.name + ".zip"

        return self.template_path.name

    @property
    def is_template_file(self) -> bool:
        """Check if is template file (.tpl)"""
        if self.template_path.name.endswith(".tpl"):
            return True
        return False

    @property
    def zip_complete(self) -> bool:
        """Zip complete"""
        return self._pkgvars.zip_complete

    @zip_complete.setter
    def zip_complete(self, z_complete: bool) -> None:
        """Set zip complete"""
        self._pkgvars.zip_complete = z_complete

    @property
    def zip_path(self) -> Path:
        """Return package tmp zip path"""
        return self._pkgvars.zip_path

    @zip_path.setter
    def zip_path(self, z_path: Path) -> None:
        """Set package tmp zip path"""
        self._pkgvars.zip_path = z_path

    @property
    def zip_tmp_folder(self) -> Path:
        """Return package tmp folder path"""
        return self._pkgvars.zip_tmp_folder

    @zip_tmp_folder.setter
    def zip_tmp_folder(self, z_tmp_folder: Path) -> None:
        """Set package tmp folder path"""
        self._pkgvars.zip_tmp_folder = z_tmp_folder

    @property
    def template_str(self) -> str:
        """Return rendered template file str"""
        return self._pkgvars.template_file_render_str

    @template_str.setter
    def template_str(self, template_content: str) -> None:
        """Set rendered template file str"""
        self._pkgvars.template_file_render_str = template_content


class TAKPackageZip:
    """TAK data package class"""

    def __init__(self, user: UserCRUD):
        self.user: UserCRUD = user
        self.helpers = Helpers(self.user)

    async def create_zip_bundles(
        # self, template_folders: list[Path], is_mission_package: bool = False
        self,
        datapackages: list[TAKDataPackage],
    ) -> None:
        """Create tak mission package packages to different app versions"""

        tasks: List[asyncio.Task[Any]] = []
        for dp in datapackages:
            if not dp.path_found:
                raise ValueError(
                    "'{}' package not found from default or extra paths '{}' '{}'".format(
                        dp.package_name, dp.default_path, dp.extra_path
                    )
                )

            LOGGER.info("Added {} to background tasks".format(dp.package_name))

            if dp.is_folder:
                tasks.append(asyncio.create_task(self.create_datapackage_zip(datapackage=dp)))
            else:
                raise ValueError(
                    "'{}' is file. create_zip_bundles works only with directories.".format(dp.default_path)
                )

        LOGGER.debug("Waiting for the zip tasks to finish")
        await asyncio.gather(*tasks)
        LOGGER.info("Background zipping tasks done")

    async def create_datapackage_zip(self, datapackage: TAKDataPackage) -> None:  # pylint: disable=too-many-locals
        """Loop through files in missionpkg templates folder"""
        # TODO maybe in memory fs for tmp files...

        package_files = datapackage.get_package_files
        datapackage.zip_tmp_folder = Path(tempfile.mkdtemp(suffix=f"_{self.user.callsign}"))
        walk_dir = datapackage.default_path
        tmp_zip_folder = datapackage.zip_tmp_folder / walk_dir.name
        if datapackage.is_mission_package:
            tmp_zip_folder = datapackage.zip_tmp_folder / f"{config.TAK_SERVER_NAME}_{walk_dir.name}"
        tmp_zip_folder.mkdir(parents=True, exist_ok=True)

        LOGGER.debug("Moving files from '{}' to '{}' for bundling.".format(walk_dir, tmp_zip_folder))

        for pkg_file_path, org_full_path in package_files.items():
            dst_file = tmp_zip_folder / pkg_file_path
            dst_file.parent.mkdir(parents=True, exist_ok=True)

            LOGGER.debug("org_full_path={} dst_file={}".format(org_full_path, dst_file))

            if dst_file.suffix == ".tpl" or org_full_path.suffix == ".tpl":
                template_f = TAKDataPackage(template_path=org_full_path, template_type=datapackage.template_type)
                await self.render_tak_manifest_template(template_f)

                dst_template_file = dst_file.with_suffix("") if dst_file.suffix == ".tpl" else dst_file

                LOGGER.debug("Handling template file -> '{}' for bundling.".format(dst_template_file))
                with open(dst_template_file, "w", encoding="utf-8") as filehandle:
                    filehandle.write(template_f.template_str)

                # Missionpackage zip specific peculiarities here
                if datapackage.is_mission_package:
                    if dst_template_file.name == "manifest.xml":
                        await self.tak_missionpackage_extras(dst_template_file, tmp_zip_folder)

            else:
                shutil.copy(org_full_path, dst_file)

        await self.zip_folder_content(str(tmp_zip_folder), str(tmp_zip_folder))

        datapackage.zip_path = Path(f"{tmp_zip_folder}.zip")
        datapackage.zip_complete = True

    async def render_tak_manifest_template(self, datapackage: TAKDataPackage) -> None:
        """Render tak manifest template"""

        template_user_vars = UserTAKTemplateVars(user=self.user, template_file=datapackage.package_single_file_path)

        with open(datapackage.package_single_file_path, "r", encoding="utf-8") as filehandle:
            template = Template(filehandle.read())
            datapackage.template_str = template.render(
                v=template_user_vars,
            )

    async def zip_folder_content(self, zip_base: str, tmp_folder: str) -> None:
        """Zip folder content into zip_base.zip"""
        await asyncio.get_running_loop().run_in_executor(
            None, write_package_zip, Path(tmp_folder), Path(f"{zip_base}.zip")
        )

    async def tak_missionpackage_extras(self, manifest_file: Path, tmp_folder: Path) -> None:
        """Check if there is some extra that needs to be done defined in the manifest"""
        manifest_rows = manifest_file.read_text().splitlines()
        for row in manifest_rows:
            # .p12 rows
            # <!--
            if "<!--" in row:
                continue

            # Add the certificate files to the zip package
            if ".p12" in row:
                await self.tak_missionpackage_add_p12(row, tmp_folder)

    async def tak_missionpackage_add_p12(self, row: str, tmp_folder: Path) -> None:
        """Handle manifest .p12 rows"""
        tmp_folder = await self.chk_manifest_file_extra_folder(row=row, tmp_folder=tmp_folder)
        # FIXME: do the blocking IO in executor
        LOGGER.info("PKCS12 Got template %s, tmp folder %s...", row, tmp_folder)
        ca_match = CA_P12_RE.search(row)
        if ca_match:
            # CoT uses the internal CFSSL CA, including its intermediate and root.
            srcdata = config.TAK_CA_CHAIN_PATH.read_bytes()
            # HTTPS endpoints are served with Let's Encrypt certificates, clients must trust those too.
            srcdata += config.TAK_LE_CHAIN_PATH.read_bytes()
            templates_folder = config.TEMPLATES_PATH
            LOGGER.info("Searching extra trust anchors from %s...", templates_folder)
            for ca_f in sorted(templates_folder.rglob("*.pem")):
                LOGGER.info("Adding PEM %s to CA bundle", ca_f.name)
                srcdata += ca_f.read_bytes()

            # Keep whatever name the manifest asked for, it is deployment prefixed by the templates
            tgtfile = Path(tmp_folder) / Path(ca_match.group(0)).name
            LOGGER.info("Creating %s", tgtfile)
            # Java based clients like ATAK only see trusted certificate entries, see pkcs12_helpers
            p12bytes = serialize_java_ca_truststore(load_ca_certificates(srcdata), "public")
            tgtfile.parent.mkdir(parents=True, exist_ok=True)
            LOGGER.debug("{} exists: {}".format(tgtfile.parent, tgtfile.parent.exists()))
            tgtfile.write_bytes(p12bytes)
            LOGGER.debug("{} exists: {}".format(tgtfile, tgtfile.exists()))
            return

        client_match = re.search(CLIENT_P12_RE_TPL.format(re.escape(self.user.callsign)), row)
        if client_match:
            # Keep whatever name the manifest asked for, it is deployment prefixed by the templates
            tgtfile = Path(tmp_folder) / Path(client_match.group(0)).name
            await asyncio.wait_for(self.user.wait_for_keypair(), timeout=KEYPAIR_TIMEOUT)
            LOGGER.info("Creating {}".format(tgtfile))
            p12bytes = convert_pem_to_pkcs12(
                self.user.certpem, self.user.certkey, self.user.callsign, None, self.user.callsign
            )
            tgtfile.parent.mkdir(parents=True, exist_ok=True)
            tgtfile.write_bytes(p12bytes)
            LOGGER.debug("{} exists: {}".format(tgtfile, tgtfile.exists()))
            return

        raise RuntimeError("IDK what to do")

    async def chk_manifest_file_extra_folder(self, row: str, tmp_folder: Path) -> Path:
        """Check folder path from manifest, return updated path if folder was located"""
        xml_value: str = row.split(">")[1].split("<")[0]
        if "/" in xml_value:
            manifest_file = tmp_folder / xml_value
            manifest_file.parent.mkdir(parents=True, exist_ok=True)
            LOGGER.info("File defined in manifest in folder {}".format(manifest_file.parent.absolute()))
            return manifest_file.parent.absolute()
        return tmp_folder

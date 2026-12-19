"""Verify the generated package zips: shutil.make_archive's entries, in manifest order."""

import shutil
import zipfile
from pathlib import Path, PurePosixPath
from typing import Dict, List, Tuple

import pytest

from takrmapi import config
from takrmapi.takutils.tak_pkg_helpers import TAKDataPackage, TAKPackageZip, write_package_zip

from tests.test_tak_package_ca import make_ca_chain, write_chain
from tests.test_tak_package_client_cert import mock_user

MANIFEST = """<MissionPackageManifest version="2">
   <Contents>
      <Content ignore="false" zipEntry="ca.p12"/>
      <Content ignore="false" zipEntry="client.p12"/>
      <Content ignore="false" zipEntry="server.pref"/>
      <Content ignore="false" zipEntry="TeamMember_Toolbar.pref"/>
      <Content ignore="false" zipEntry="Maps/MML_Peruskartta.xml"/>
   </Contents>
</MissionPackageManifest>
"""
FILES = ("Maps/MML_Peruskartta.xml", "README.txt", "TeamMember_Toolbar.pref", "ca.p12", "client.p12", "server.pref")
MISSION_VARIANTS = sorted(
    path for path in (config.TAK_MISSIONPKG_TEMPLATES_FOLDER / "default").iterdir() if path.is_dir()
)
DATA_PACKAGES = [
    pytest.param(template_type, path, id=f"{template_type}-{path.name}")
    for template_type, parent in (
        ("environment", config.TAK_DATAPACKAGE_TEMPLATES_FOLDER / "default" / "environment-packages"),
        ("client", config.TAK_DATAPACKAGE_TEMPLATES_FOLDER / "default" / "client-packages"),
        ("vite", config.VITE_ASSET_SET_TEMPLATES_FOLDER / "default"),
        ("vite", config.VITE_ASSET_SET_TEMPLATES_FOLDER / "neutral"),
    )
    for path in sorted(parent.iterdir())
    if path.is_dir()
]
Entry = Tuple[int, int, int, int, int, Tuple[int, int, int, int, int, int], bytes]


def make_package(folder: Path, manifest: bool) -> None:
    """Package folder whose files carry their own name as content"""
    for name in FILES:
        (folder / name).parent.mkdir(parents=True, exist_ok=True)
        (folder / name).write_text(name, encoding="utf-8")
    if manifest:
        (folder / "MANIFEST").mkdir()
        (folder / "MANIFEST" / "manifest.xml").write_text(MANIFEST, encoding="utf-8")


def zip_entries(target: Path) -> Dict[str, Entry]:
    """Compression, CRC, sizes, attributes, time and content of every entry, by name"""
    with zipfile.ZipFile(target) as package:
        names = package.namelist()
        assert len(names) == len(set(names)), f"{target.name} has duplicate entries"
        return {
            info.filename: (
                info.compress_type,
                info.CRC,
                info.file_size,
                info.compress_size,
                info.external_attr,
                info.date_time,
                package.read(info),
            )
            for info in package.infolist()
        }


def assert_make_archive_entries(folder: Path, target: Path, tmp_path: Path) -> List[str]:
    """target holds exactly what shutil.make_archive writes for folder, directories before their content.

    Returns the entry names in zip order.
    """
    reference = Path(shutil.make_archive(str(tmp_path / "make_archive"), "zip", folder))
    assert zip_entries(target) == zip_entries(reference)
    with zipfile.ZipFile(target) as package:
        names = package.namelist()
    for index, name in enumerate(names):
        for parent in PurePosixPath(name).parents[:-1]:
            assert names.index(f"{parent}/") < index, f"{name} comes before its directory"
    return names


async def render_package(template_type: str, template: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Build the package zip the way the API does, return the zip; its folder stays next to it"""
    chain = make_ca_chain(["test CFSSL root", "test CFSSL intermediate"])
    monkeypatch.setattr(config, "TAK_CA_CHAIN_PATH", write_chain(tmp_path / "ca_chain.pem", chain))
    monkeypatch.setattr(config, "TAK_LE_CHAIN_PATH", write_chain(tmp_path / "fullchain.pem", chain))
    target = TAKDataPackage(template_path=template, template_type=template_type)
    await TAKPackageZip(mock_user()).create_zip_bundles(datapackages=[target])
    assert target.zip_complete
    return target.zip_path


def test_zip_follows_the_manifest_order(tmp_path: Path) -> None:
    """Directories first, then the files the manifest lists in its order, the rest after them, sorted."""
    make_package(tmp_path / "pkg", manifest=True)
    write_package_zip(tmp_path / "pkg", tmp_path / "pkg.zip")
    with zipfile.ZipFile(tmp_path / "pkg.zip") as package:
        assert package.namelist() == [
            "MANIFEST/",
            "Maps/",
            "ca.p12",
            "client.p12",
            "server.pref",
            "TeamMember_Toolbar.pref",
            "Maps/MML_Peruskartta.xml",
            "MANIFEST/manifest.xml",
            "README.txt",
        ]
        assert package.read("server.pref") == b"server.pref"


def test_zip_without_manifest_is_sorted(tmp_path: Path) -> None:
    """No manifest, no preference: the zip is still the same on every file system."""
    make_package(tmp_path / "pkg", manifest=False)
    write_package_zip(tmp_path / "pkg", tmp_path / "pkg.zip")
    with zipfile.ZipFile(tmp_path / "pkg.zip") as package:
        assert package.namelist() == ["Maps/", *sorted(FILES)]


def test_nested_folders_match_make_archive(tmp_path: Path) -> None:
    """Nested and empty directories get the same entries as with shutil.make_archive."""
    folder = tmp_path / "pkg"
    make_package(folder, manifest=True)
    (folder / "certs" / "deep" / "deeper").mkdir(parents=True)
    (folder / "certs" / "deep" / "deeper" / "x.p12").write_bytes(bytes(range(256)) * 64)
    (folder / "empty").mkdir()
    write_package_zip(folder, tmp_path / "pkg.zip")
    names = assert_make_archive_entries(folder, tmp_path / "pkg.zip", tmp_path)
    assert names[:6] == ["MANIFEST/", "Maps/", "certs/", "certs/deep/", "certs/deep/deeper/", "empty/"]


@pytest.mark.asyncio
@pytest.mark.parametrize("variant", MISSION_VARIANTS, ids=lambda path: path.name)
async def test_mission_package_is_make_archive_with_server_pref_first(
    variant: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Same entries and bytes as shutil.make_archive. TAKX imports only the first .pref, so server.pref leads."""
    package = await render_package("mission", variant, tmp_path, monkeypatch)
    try:
        names = assert_make_archive_entries(package.with_suffix(""), package, tmp_path)
    finally:
        shutil.rmtree(package.parent)
    prefs = [name for name in names if name.endswith(".pref")]
    p12s = [name for name in names if name.endswith(".p12")]
    assert prefs[0] == "server.pref", f"{variant.name} zip starts with {prefs[0]}"
    assert len(p12s) == 2, f"{variant.name} zip does not carry both certificates"
    assert all(names.index(p12) < names.index("server.pref") for p12 in p12s)


@pytest.mark.asyncio
@pytest.mark.parametrize(("template_type", "template"), DATA_PACKAGES)
async def test_data_package_is_make_archive(
    template_type: str, template: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Profile, client and splash packages keep the entries and bytes shutil.make_archive gave them."""
    package = await render_package(template_type, template, tmp_path, monkeypatch)
    try:
        assert_make_archive_entries(package.with_suffix(""), package, tmp_path)
    finally:
        shutil.rmtree(package.parent)

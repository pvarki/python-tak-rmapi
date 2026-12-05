"""Public downloads accept named UI mission packages only."""

import base64
import secrets
import shutil
from io import BytesIO
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit
from zipfile import ZipFile

import pytest
from fastapi.testclient import TestClient

from takrmapi import config
from takrmapi.takutils.tak_pkg_helpers import TAKDataPackage
from takrmapi.takutils.tak_pkg_vars import TAKViteAssetVars
from takrmapi.takutils.tak_pkg_viteasset import TAKViteAsset

BASE = "/api/v1/tak-missionpackages"
USER = {"uuid": "sample", "callsign": "sample", "x509cert": ""}


def test_file_api_removed(mtlsclient: TestClient) -> None:
    paths = mtlsclient.get("/api/openapi.json").json()["paths"]
    assert not any("/tak-datapackages" in route for route in paths)
    for endpoint in ("client-file/sample", "client-package/sample", "environment-package/sample", "package-list"):
        response = mtlsclient.get("/api/v1/tak-datapackages/" + endpoint)
        assert response.status_code == 404


@pytest.fixture
def mission_root(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(config, "TAK_MISSIONPKG_TEMPLATES_FOLDER", tmp_path)
    root = tmp_path / "default"
    root.mkdir()
    return root


@pytest.mark.parametrize("variant", ["atak", "itak", "tak-tracker"])
def test_ui_zip_uses_selected_canonical_sources(mtlsclient: TestClient, mission_root: Path, variant: str) -> None:
    folder = mission_root / variant
    folder.mkdir()
    data = folder / "map.xml"
    data.write_text("<map/>")
    (folder / "map-copy.xml").symlink_to(data)
    pref = folder / "settings.pref.tpl"
    pref.write_text("{{ v.client_cert_name }}")
    with patch("shutil.copy", wraps=shutil.copy) as copied, patch("builtins.open", wraps=open) as opened:
        response = mtlsclient.post(f"{BASE}/client-zip/{variant}.zip", json=USER)
    assert response.status_code == 200
    assert [call.args[0] for call in copied.call_args_list] == [data.resolve(), data.resolve()]
    opened.assert_any_call(pref.resolve(), "r", encoding="utf-8")
    with ZipFile(BytesIO(response.content)) as archive:
        assert {k: archive.read(k) for k in archive.namelist()} == {
            "map.xml": b"<map/>",
            "map-copy.xml": b"<map/>",
            "settings.pref": b"sample",
        }


def test_ephemeral_download_rechecks_the_variant(
    mtlsclient: TestClient, mission_root: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("TAKRMAPI_SECRET_KEY", base64.b64encode(secrets.token_bytes(32)).decode())
    monkeypatch.setattr(TAKDataPackage, "_ephemeral_aes_key", b"")
    monkeypatch.setattr(TAKDataPackage, "_ephemeral_hmac_key", b"")
    folder = mission_root / "atak"
    folder.mkdir()
    (folder / "test.pref").write_text("client settings")
    issued = mtlsclient.post(f"{BASE}/ephemeral/atak", json=USER)
    assert issued.status_code == 200
    download = urlsplit(issued.json()["ephemeral_url"]).path
    response = mtlsclient.get(download)
    assert response.status_code == 200
    with ZipFile(BytesIO(response.content)) as archive:
        assert archive.read("test.pref") == b"client settings"
    monkeypatch.setattr(config, "TAK_MISSIONPKG_ENABLED_PACKAGES", [])
    assert mtlsclient.get(download).status_code == 404


def test_unsupported_variant_rejected_before_zip_or_link(mtlsclient: TestClient, mission_root: Path) -> None:
    (mission_root / "unpublished").mkdir()
    (mission_root / "atak").symlink_to(mission_root / "unpublished")
    for variant in ("unpublished", "atak", "%2Fsample", "%2E%2E%2Fsample"):
        assert mtlsclient.post(f"{BASE}/client-zip/{variant}.zip", json=USER).status_code == 404
        assert mtlsclient.post(f"{BASE}/ephemeral/{variant}", json=USER).status_code == 404


@pytest.mark.parametrize("directory", [True, False])
def test_zip_rejects_out_of_package_member(mtlsclient: TestClient, mission_root: Path, directory: bool) -> None:
    folder = mission_root / "atak"
    folder.mkdir()
    target = mission_root / "other"
    if directory:
        target.mkdir()
    else:
        target.write_text("fixture")
    (folder / "alias").symlink_to(target)
    response = mtlsclient.post(f"{BASE}/client-zip/atak.zip", json=USER)
    assert response.status_code == 404
    assert response.json() == {"detail": "Package path not found"}


def test_trusted_vite_source(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    image = tmp_path / "splash.png"
    image.touch()
    monkeypatch.setattr(TAKViteAssetVars, "vite_asset_default_folder", tmp_path)
    (asset,) = TAKViteAsset.get_vite_packages()
    assert asset.package_single_file_path == image

"""Check the browser settings without running container initialization."""

import json
from pathlib import Path
import subprocess

import pytest


@pytest.mark.parametrize("variable", ["TI_DOWNLOADS_BASE_URL", "TI_DOCS_BASE_URL"])
@pytest.mark.parametrize(
    "base",
    [
        "https://mirror.example:8443/files/",
        "https://mirror.example/files?rev=2",
        "https://mirror.example/files#top",
        "https:///files",
    ],
)
def test_mirror_config(tmp_path: Path, variable: str, base: str) -> None:
    """Only a usable base URL may reach the browser."""
    script = (Path(__file__).parents[1] / "docker/entrypoint.sh").read_text()
    script = script.split(". /container-init.sh\n", 1)[1].replace("/ui_", "./ui_")
    result = subprocess.run(
        ["/bin/bash", "-ec", script, "entrypoint", "true"],
        cwd=tmp_path,
        env={variable: base},
        check=False,
    )
    output = tmp_path / "ui_files/tak/config.json"
    if base == "https://mirror.example:8443/files/":
        assert result.returncode == 0
        if variable == "TI_DOWNLOADS_BASE_URL":
            assert json.loads(output.read_text())["downloadsBaseUrl"] == base.rstrip("/")
    else:
        assert result.returncode != 0
        assert not output.exists()

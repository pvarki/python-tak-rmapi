"""The guide link of the product description follows the configured base URL"""

import asyncio

import pytest

from takrmapi import config
from takrmapi.api.description import return_product_description_extended


@pytest.mark.parametrize(("language", "guide"), [("fi", "fi"), ("sv", "sv"), ("en", "en"), ("de", "en")])
def test_docs_link_follows_base_url(monkeypatch: pytest.MonkeyPatch, language: str, guide: str) -> None:
    """A deployment with its own copy of the docs gets links to that copy"""
    monkeypatch.setattr(config, "DOCS_BASE_URL", "https://docs.island.example")
    description = asyncio.run(return_product_description_extended(language))
    assert description.docs == f"https://docs.island.example/{guide}/guides/tak-guide"


def test_docs_link_defaults_to_public_site() -> None:
    """Nothing changes for a deployment that sets nothing"""
    description = asyncio.run(return_product_description_extended("en"))
    assert description.docs == "https://docs.opendefence.fi/en/guides/tak-guide"

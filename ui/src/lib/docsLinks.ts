/** Pages of the TAK guide on docs.opendefence.fi, by locale. Slugs are Outline's: they change only if a page is re-created. */
const DOCS_TAK_GUIDE = "https://docs.opendefence.fi/{locale}/guides/tak-guide/";

const PAGES = {
  "takx-windows": {
    en: "download-install-takx-on-windows-tlZlkjaMjc",
    fi: "lataa-ja-asenna-takx-windowsiin-HyNky1TE3d",
    sv: "ladda-ner-och-installera-takx-pa-windows-Pp9EVJ7j3W",
  },
  "takx-linux": {
    en: "download-install-takx-on-linux-V3AfcnYzEc",
    fi: "lataa-ja-asenna-takx-linuxiin-zjgcPPB47B",
    sv: "ladda-ner-och-installera-takx-pa-linux-wdtfXoppSd",
  },
  "takx-callsign-windows": {
    en: "set-your-callsign-and-location-hHoZPDO3VL",
    fi: "aseta-kutsutunnus-ja-sijainti-fejjrdhgMm",
    sv: "ange-anropssignal-och-position-PE0l4uPdeZ",
  },
  "takx-callsign-linux": {
    en: "set-your-callsign-and-location-oSx8cxh23i",
    fi: "aseta-kutsutunnus-ja-sijainti-4l52ekdlID",
    sv: "ange-anropssignal-och-position-eLne69ebjd",
  },
  wintak: {
    en: "set-language-localization-for-wintak-GstcQifMVj",
    fi: "aseta-wintakn-kieli-ja-lokalisointi-h2H6q8rgOi",
    sv: "stall-in-sprak-och-lokalisering-for-wintak-20Oabj2Esq",
  },
} as const;

export type DocsPage = keyof typeof PAGES;

/** Link to a docs page in the UI's language; English for any other language. */
export function docsLink(page: DocsPage, language: string | undefined): string {
  const lang = (language ?? "").slice(0, 2);
  const locale = lang === "fi" || lang === "sv" ? lang : "en";
  return DOCS_TAK_GUIDE.replace("{locale}", locale) + PAGES[page][locale];
}

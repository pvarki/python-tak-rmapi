import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { OpenInAppButton } from "../OpenInAppButton";
import { TakAwareStoreBadge } from "../TakAwareStoreBadge";
import { Button } from "../ui/button";
import { ZipButton } from "../ZipButton";

import { ATAK_IMPORT_LINK } from "@/lib/importLinks";
import { ITAK_APP_STORE_URL } from "@/lib/storeLinks";

/** Client package for iTAK, the alternative to TAK Aware. */
const ITAK_VARIANT = "itak";

interface Props {
  /** TAK Aware's client package variant. */
  variant: string;
}

export function IosTab({ variant }: Props) {
  const { t } = useTranslation("tak");

  return (
    <div className="mt-4">
      <p className="text-lg font-semibold">{t("tabs.ios.title")}</p>
      <div className="font-normal">
        <p>{t("tabs.ios.step0_app")}</p>
        <div className="mt-2">
          <TakAwareStoreBadge />
        </div>

        <p className="mt-4 mb-2">{t("tabs.ios.step1_open")}</p>
        {/* TAK Aware takes ATAK's import links, so iOS gets the same link as Android. */}
        <OpenInAppButton
          variant={variant}
          importLink={ATAK_IMPORT_LINK}
          textKey="tabs.ios.open_takaware"
        />

        <p className="pt-8 pb-2">{t("tabs.ios.open_takaware_manual_note")}</p>

        <p>{t("tabs.ios.step1_download")}</p>
        <ZipButton zipVariant={variant} className="p-2" />
      </div>
      <div className="mt-4">
        <p className="mb-2">{t("tabs.ios.instructions_short")}</p>
        <Button asChild variant="secondary">
          {/* eslint-disable-next-line */}
          <Link to={"/ios/1" as any}>{t("tabs.ios.open_instructions")}</Link>
        </Button>
      </div>

      <div className="mt-8 pt-6 border-t font-normal">
        <p className="font-semibold">{t("tabs.ios.itak.title")}</p>
        <p className="text-sm text-muted-foreground mt-2">
          {t("tabs.ios.itak.description")}
        </p>
        <div className="mt-4 space-y-2">
          <div>
            <Button asChild variant="outline">
              <a
                href={ITAK_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("tabs.ios.itak.store")}
              </a>
            </Button>
          </div>
          <div>
            <ZipButton
              zipVariant={ITAK_VARIANT}
              variant="outline"
              className="p-2"
            />
          </div>
          <div>
            <Button asChild variant="outline">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <Link to={"/itak/1" as any}>
                {t("tabs.ios.itak.open_instructions")}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

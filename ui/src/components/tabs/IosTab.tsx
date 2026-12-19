import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { OpenInAppButton } from "../OpenInAppButton";
import { StoreBadge } from "../StoreBadge";
import { TakAwareStoreBadge } from "../TakAwareStoreBadge";
import { Button } from "../ui/button";
import { ZipButton } from "../ZipButton";

import { Alternative, MAIN_ACTION, Step } from "./TabParts";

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
    <div className="mt-4 space-y-6">
      <p className="text-lg font-semibold">{t("tabs.ios.title")}</p>
      <Step n={1} title={t("tabs.ios.step1_app")}>
        <TakAwareStoreBadge />
      </Step>
      <Step n={2} title={t("tabs.ios.step2_open")}>
        {/* TAK Aware takes ATAK's import links, so iOS gets the same link as Android. */}
        <OpenInAppButton
          variant={variant}
          importLink={ATAK_IMPORT_LINK}
          textKey="tabs.ios.open_takaware"
          {...MAIN_ACTION}
        />
      </Step>
      <Alternative title={t("tabs.ios.alternative.title")}>
        <p>{t("tabs.ios.alternative.text")}</p>
        <div className="flex flex-wrap gap-2">
          <ZipButton zipVariant={variant} variant="outline" size="sm" />
          <Button asChild variant="outline" size="sm">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <Link to={"/ios/1" as any}>{t("tabs.ios.open_instructions")}</Link>
          </Button>
        </div>
      </Alternative>
      <Alternative title={t("tabs.ios.itak.title")}>
        <p>{t("tabs.ios.itak.description")}</p>
        <StoreBadge
          store="apple"
          href={ITAK_APP_STORE_URL}
          label={t("tabs.ios.itak.store")}
        />
        <div className="flex flex-wrap gap-2">
          <ZipButton zipVariant={ITAK_VARIANT} variant="outline" size="sm" />
          <Button asChild variant="outline" size="sm">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <Link to={"/itak/1" as any}>
              {t("tabs.ios.itak.open_instructions")}
            </Link>
          </Button>
        </div>
      </Alternative>
    </div>
  );
}

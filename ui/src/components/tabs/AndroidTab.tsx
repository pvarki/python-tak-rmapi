import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { OpenInAppButton } from "../OpenInAppButton";
import { StoreBadge } from "../StoreBadge";
import { Button } from "../ui/button";
import { ZipButton } from "../ZipButton";

import { Alternative, MAIN_ACTION, Step } from "./TabParts";

import { ATAK_IMPORT_LINK } from "@/lib/importLinks";
import { ATAK_PLAY_STORE_URL } from "@/lib/storeLinks";

interface Props {
  variant: string;
}

export function AndroidTab({ variant }: Props) {
  const { t } = useTranslation("tak");

  return (
    <div className="mt-4 space-y-6">
      <p className="text-lg font-semibold">{t("tabs.android.title")}</p>
      <Step n={1} title={t("tabs.android.step1_app")}>
        <StoreBadge
          store="google"
          href={ATAK_PLAY_STORE_URL}
          label={t("tabs.android.store")}
        />
      </Step>
      <Step n={2} title={t("tabs.android.step2_open")}>
        <OpenInAppButton
          variant={variant}
          importLink={ATAK_IMPORT_LINK}
          textKey="tabs.android.open_atak"
          {...MAIN_ACTION}
        />
      </Step>
      <Alternative title={t("tabs.android.alternative.title")}>
        <p>{t("tabs.android.alternative.text")}</p>
        <div className="flex flex-wrap gap-2">
          <ZipButton zipVariant={variant} variant="outline" size="sm" />
          <Button asChild variant="outline" size="sm">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <Link to={"/android/1" as any}>
              {t("tabs.android.open_instructions")}
            </Link>
          </Button>
        </div>
      </Alternative>
    </div>
  );
}

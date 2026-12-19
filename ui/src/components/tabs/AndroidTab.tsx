import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { OpenInAppButton } from "../OpenInAppButton";
import { Button } from "../ui/button";
import { ZipButton } from "../ZipButton";

import { ATAK_IMPORT_LINK } from "@/lib/importLinks";

interface Props {
  variant: string;
}

export function AndroidTab({ variant }: Props) {
  const { t } = useTranslation("tak");

  return (
    <div className="mt-4">
      <p className="text-lg font-semibold">{t("tabs.android.title")}</p>
      <div className="font-normal">
        <OpenInAppButton
          variant={variant}
          importLink={ATAK_IMPORT_LINK}
          textKey="tabs.android.open_atak"
        />

        <p className="pt-8 pb-2">{t("tabs.android.open_atak_manual_note")}</p>

        <p>{t("tabs.android.step1_download")}</p>
        <ZipButton zipVariant={variant} className="p-2" />
      </div>
      <div className="mt-4">
        <p className="mb-2">{t("tabs.android.instructions_short")}</p>
        <Button asChild variant="secondary">
          {/* eslint-disable-next-line */}
          <Link to={"/android/1" as any}>
            {t("tabs.android.open_instructions")}
          </Link>
        </Button>
      </div>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { TakxCallsignNote } from "../TakxCallsignNote";
import { TakxDownload } from "../TakxDownload";
import { Button } from "../ui/button";
import { ZipButton } from "../ZipButton";

import type { DesktopOs } from "@/lib/detectPlatform";

interface Props {
  os: DesktopOs;
  variant: string;
}

export function DesktopTab({ os, variant }: Props) {
  const { t } = useTranslation("tak");

  return (
    <div className="mt-4">
      <p className="text-lg font-semibold">{t("tabs.desktop.title")}</p>
      <div className="font-normal space-y-4 mt-2">
        <div className="space-y-2">
          <p>{t("tabs.desktop.step1_installer")}</p>
          <TakxDownload os={os} />
        </div>
        <div>
          <p>{t("tabs.desktop.step2_package")}</p>
          <ZipButton zipVariant={variant} className="p-2" />
          <p className="text-xs mt-2 text-muted-foreground pl-2 border-l-2 border-muted-foreground">
            {t("tabs.desktop.package_note")}
          </p>
        </div>
        <TakxCallsignNote os={os} />
      </div>
      <div className="mt-4">
        <p className="mb-2">{t("tabs.desktop.instructions_short")}</p>
        <Button asChild variant="secondary">
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <Link to={`/${os}/1` as any}>
            {t("tabs.desktop.open_instructions")}
          </Link>
        </Button>
      </div>

      {os === "windows" && (
        <div className="mt-8 pt-6 border-t font-normal">
          <p className="font-semibold">{t("tabs.windows.wintak.title")}</p>
          <p className="text-sm text-muted-foreground mt-2">
            {t("tabs.windows.wintak.description")}
          </p>
          <Button asChild variant="outline" className="mt-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <Link to={"/wintak/1" as any}>
              {t("tabs.windows.wintak.open_instructions")}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

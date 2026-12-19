import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "./ui/button";

import { WINTAK_DOWNLOAD_URL } from "@/lib/storeLinks";

/** WinTAK from the Defence Forces' download location; it is not served by the platform. */
export function WintakDownload() {
  const { t } = useTranslation("tak");

  return (
    <Button asChild variant="outline">
      <a href={WINTAK_DOWNLOAD_URL}>
        <Download />
        {t("tabs.desktop.wintak_download")}
      </a>
    </Button>
  );
}

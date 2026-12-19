import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "./ui/button";
import { Spinner } from "./ui/spinner";

import { takxFileHref, useTakxManifest } from "@/hooks/useTakxManifest";
import type { DesktopOs } from "@/lib/detectPlatform";

/** TAKX installer download for one OS, with size and SHA-256 to check it. */
export function TakxDownload({ os }: { os: DesktopOs }) {
  const { t, i18n } = useTranslation("tak");
  const manifest = useTakxManifest();

  if (manifest === undefined) return <Spinner className="size-6" />;

  const file = manifest?.files.find((candidate) => candidate.os === os);
  if (!manifest || !file) {
    return (
      <p className="text-sm text-muted-foreground pl-2 border-l-2 border-muted-foreground">
        {t("takx.unavailable")}
      </p>
    );
  }

  const sizeMb = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 0,
  }).format(file.size / 1_000_000);

  return (
    <div className="space-y-2">
      <Button asChild>
        <a href={takxFileHref(file)} download={file.name}>
          <Download />
          {t("takx.download", { version: manifest.version })}
        </a>
      </Button>
      <div className="text-xs text-muted-foreground space-y-1 min-w-0">
        <p className="break-words">
          {t("takx.file", { name: file.name, size: sizeMb })}
        </p>
        <p>{t("takx.checksum")}</p>
        <p
          className="break-words text-foreground"
          style={{
            fontFamily: "ui-monospace, monospace",
            wordBreak: "break-all",
            userSelect: "all",
          }}
        >
          {file.sha256}
        </p>
      </div>
    </div>
  );
}

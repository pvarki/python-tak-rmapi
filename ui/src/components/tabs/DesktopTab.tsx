import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import { TakxCallsignNote } from "../TakxCallsignNote";
import { TakxDownload } from "../TakxDownload";
import { Button } from "../ui/button";
import { WintakDownload } from "../WintakDownload";
import { ZipButton } from "../ZipButton";

import { MAIN_ACTION, Step } from "./TabParts";

import type { DesktopOs } from "@/lib/detectPlatform";
import { docsLink } from "@/lib/docsLinks";

interface Props {
  os: DesktopOs;
  variant: string;
}

export function DesktopTab({ os, variant }: Props) {
  const { t, i18n } = useTranslation("tak");
  const windows = os === "windows";

  return (
    <div className="mt-4 space-y-6">
      <p className="text-lg font-semibold">{t(`tabs.desktop.title_${os}`)}</p>
      <Step n={1} title={t(`tabs.desktop.step1_app_${os}`)}>
        <TakxDownload os={os}>{windows && <WintakDownload />}</TakxDownload>
      </Step>
      <Step n={2} title={t("tabs.desktop.step2_package")}>
        <ZipButton zipVariant={variant} {...MAIN_ACTION} />
        <p className="pl-2 text-xs text-muted-foreground border-l-2 border-muted-foreground">
          {t(`tabs.desktop.package_note_${os}`)}
        </p>
      </Step>
      <TakxCallsignNote os={os} />
      <section className="space-y-2 text-sm">
        <p>{t("tabs.desktop.guides")}</p>
        <div className="flex flex-wrap gap-2">
          <DocsButton href={docsLink(`takx-${os}`, i18n.language)}>
            {t("tabs.desktop.guide_takx")}
          </DocsButton>
          {windows && (
            <DocsButton href={docsLink("wintak", i18n.language)}>
              {t("tabs.desktop.guide_wintak")}
            </DocsButton>
          )}
        </div>
      </section>
    </div>
  );
}

function DocsButton({ href, children }: { href: string; children: string }) {
  return (
    <Button asChild variant="outline" size="sm">
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
        <ExternalLink />
      </a>
    </Button>
  );
}

import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import { TAKX_GUIDE } from "@/components/instructions/takx/takxGuide";
import { TakxCallsignNote } from "@/components/TakxCallsignNote";
import { TakxDownload } from "@/components/TakxDownload";
import { Button } from "@/components/ui/button";
import { WintakDownload } from "@/components/WintakDownload";
import { ZipButton } from "@/components/ZipButton";
import type { DesktopOs } from "@/lib/detectPlatform";
import { docsLink } from "@/lib/docsLinks";

/** The callsign note, the TAKX installer and the client package. */
const TakxFiles = ({ os }: { os: DesktopOs }) => (
  <div className="space-y-4">
    <TakxCallsignNote os={os} />
    <TakxDownload os={os} />
    <ZipButton zipVariant={TAKX_GUIDE.packageVariant} className="p-2" />
  </div>
);

export const WindowsTakxDownload = () => <TakxFiles os="windows" />;

export const LinuxTakxDownload = () => <TakxFiles os="linux" />;

/** WinTAK's download and its guide on docs.opendefence.fi. */
export const WintakLinks = () => {
  const { t, i18n } = useTranslation("tak");

  return (
    <div className="flex flex-wrap gap-2">
      <WintakDownload />
      <Button asChild variant="outline">
        <a
          href={docsLink("wintak", i18n.language)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("tabs.desktop.guide_wintak")}
          <ExternalLink />
        </a>
      </Button>
    </div>
  );
};

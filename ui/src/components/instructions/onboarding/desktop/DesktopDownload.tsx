import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { TAKX_GUIDE } from "@/components/instructions/takx/takxGuide";
import { TakxCallsignNote } from "@/components/TakxCallsignNote";
import { TakxDownload } from "@/components/TakxDownload";
import { Button } from "@/components/ui/button";
import { ZipButton } from "@/components/ZipButton";
import type { DesktopOs } from "@/lib/detectPlatform";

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

export const WintakInstructionsLink = () => {
  const { t } = useTranslation("tak");

  return (
    <Button asChild variant="outline">
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <Link to={"/wintak/1" as any}>
        {t("tabs.windows.wintak.open_instructions")}
      </Link>
    </Button>
  );
};

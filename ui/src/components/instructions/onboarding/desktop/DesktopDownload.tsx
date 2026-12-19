import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { TakxDownload } from "@/components/TakxDownload";
import { Button } from "@/components/ui/button";

export const WindowsTakxDownload = () => <TakxDownload os="windows" />;

export const LinuxTakxDownload = () => <TakxDownload os="linux" />;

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

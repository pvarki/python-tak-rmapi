import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "./ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EphemeralUrl {
  ephemeral_url: string;
}

interface Props {
  variant: string;
  /** The app's import link (lib/importLinks); the package URL is appended to it. */
  importLink: string;
  /**
   * Locale key of the button text. The dialog texts sit next to it under
   * `<textKey>_dialog`: title, description, open and note.
   */
  textKey: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Fetches a short-lived link to the user's client package and hands it to the
 * app through its import link, after a confirmation dialog.
 */
export function OpenInAppButton({
  variant,
  importLink,
  textKey,
  className,
  style,
}: Props) {
  const { t } = useTranslation("tak");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [appUrl, setAppUrl] = useState("");

  const handleOpen = async () => {
    try {
      const response = await fetch(
        `/api/v1/product/proxy/tak/api/v1/tak-missionpackages/ephemeral/${variant}`,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = (await response.json()) as EphemeralUrl;
      setAppUrl(`${importLink}${data.ephemeral_url}`);
      setIsDialogOpen(true);
    } catch (error) {
      console.error("Error fetching ephemeral URL:", error);
    }
  };

  return (
    <>
      <Button
        onClick={() => void handleOpen()}
        className={className}
        style={style}
      >
        {t(textKey)}
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="mt-2">
              {t(`${textKey}_dialog.title`)}
            </DialogTitle>
            <DialogDescription>
              {t(`${textKey}_dialog.description`)}
            </DialogDescription>
          </DialogHeader>
          <Button asChild>
            {/* Native navigation hands the tak: URL to the phone; the router blocks it. */}
            <a href={appUrl} onClick={() => setIsDialogOpen(false)}>
              {t(`${textKey}_dialog.open`)}
            </a>
          </Button>
          <div className="mt-4">{t(`${textKey}_dialog.note`)}</div>
        </DialogContent>
      </Dialog>
    </>
  );
}

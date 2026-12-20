import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "../ui/button";
import { ZipButton } from "../ZipButton";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useMetadata } from "@/hooks/use-metadata";
interface Props {
  variant: string;
}

interface EphemeralUrl {
  ephemeral_url: string;
}

export function AndroidTab({ variant }: Props) {
  const { t } = useTranslation("tak");
  const { atakAutoImport } = useMetadata();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [takUrl, setTakUrl] = useState("");

  const handleOpenATAK = async () => {
    try {
      const response = await fetch(
        `/api/v1/product/proxy/tak/api/v1/tak-missionpackages/ephemeral/${variant}`,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = (await response.json()) as EphemeralUrl;
      const fullTakUrl = `tak://com.atakmap.app/import?url=${data.ephemeral_url}`;
      setTakUrl(fullTakUrl);
      setIsDialogOpen(true);
    } catch (error) {
      console.error("Error fetching ephemeral URL:", error);
      // You might want to show an error toast/notification here
    }
  };

  return (
    <div className="mt-4">
      <p className="text-lg font-semibold">{t("tabs.android.title")}</p>
      <div className="font-normal">
        {atakAutoImport !== false && (
          <>
            <Button onClick={() => void handleOpenATAK()}>
              {t("tabs.android.open_atak")}
            </Button>

            <p className="pt-8 pb-2">
              {t("tabs.android.open_atak_manual_note")}
            </p>
          </>
        )}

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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="mt-2">
              {t("tabs.android.open_atak_dialog.title")}
            </DialogTitle>
            <DialogDescription>
              {t("tabs.android.open_atak_dialog.description")}
            </DialogDescription>
          </DialogHeader>
          <Button asChild>
            {/* Native navigation hands the tak: URL to Android; the router blocks it. */}
            <a href={takUrl} onClick={() => setIsDialogOpen(false)}>
              {t("tabs.android.open_atak_dialog.open")}
            </a>
          </Button>
          <div className="mt-4">{t("tabs.android.open_atak_dialog.note")}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

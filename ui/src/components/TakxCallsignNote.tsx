import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useMetadata } from "@/hooks/use-metadata";
import type { DesktopOs } from "@/lib/detectPlatform";
import { docsLink } from "@/lib/docsLinks";

/** TAKX ignores the callsign in the client package: tell the user to set it, with a link to the guide's page. */
export function TakxCallsignNote({ os }: { os: DesktopOs }) {
  const { t, i18n } = useTranslation("tak");
  const { callsign } = useMetadata();

  return (
    <div
      role="note"
      className="flex gap-3 rounded-md border border-yellow-500 bg-yellow-500/10 p-3 text-sm"
    >
      <TriangleAlert
        className="h-5 w-5 shrink-0"
        style={{ color: "#eab308" }}
      />
      <div className="space-y-1">
        <p className="font-semibold">{t("takx.callsign_note.title")}</p>
        <p>{t("takx.callsign_note.text", { callsign })}</p>
        <a
          href={docsLink(`takx-callsign-${os}`, i18n.language)}
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-medium"
        >
          {t("takx.callsign_note.link")}
        </a>
      </div>
    </div>
  );
}

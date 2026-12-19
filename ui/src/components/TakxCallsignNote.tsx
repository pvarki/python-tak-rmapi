import { Link } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

import { forOs } from "@/components/instructions/guide/types";
import { TAKX_GUIDE } from "@/components/instructions/takx/takxGuide";
import { useMetadata } from "@/hooks/use-metadata";
import type { DesktopOs } from "@/lib/detectPlatform";

const CALLSIGN_STEP = "callsign";

/** TAKX ignores the callsign in the client package: tell the user to set it, with a link to the guide's step. */
export function TakxCallsignNote({ os }: { os: DesktopOs }) {
  const { t } = useTranslation("tak");
  const { callsign } = useMetadata();
  const phase =
    forOs(TAKX_GUIDE.phases, os).findIndex((candidate) =>
      candidate.steps.some((step) => step.id === CALLSIGN_STEP),
    ) + 1;

  return (
    <div
      role="note"
      className="flex gap-3 rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm"
    >
      <TriangleAlert className="size-5 shrink-0 text-amber-500" />
      <div className="space-y-1">
        <p className="font-semibold">{t("takx.callsign_note.title")}</p>
        <p>{t("takx.callsign_note.text", { callsign })}</p>
        <Link
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          to={`/${os}/${phase}` as any}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          search={{ step: CALLSIGN_STEP } as any}
          className="underline font-medium"
        >
          {t("takx.callsign_note.link")}
        </Link>
      </div>
    </div>
  );
}

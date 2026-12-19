import { useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { StepGuide } from "./StepGuide";
import { forOs } from "./types";
import type { Guide } from "./types";

import { InstructionsWizard } from "@/components/InstructionWizard";
import type { DesktopOs } from "@/lib/detectPlatform";

interface Props {
  guide: Guide;
  /** Route of the wizard; phase n is at `${basePath}/n`. */
  basePath: string;
  os?: DesktopOs;
}

/** Wizard frame (progress, navigation) for a data-driven guide. */
export function GuideInstructionPage({ guide, basePath, os }: Props) {
  const { t } = useTranslation("tak");
  const phases = forOs(guide.phases, os).map((phase, index) => ({
    id: index + 1,
    title: t(phase.title),
  }));

  return <InstructionsWizard phases={phases} basePath={basePath} />;
}

/** The steps of one phase, rendered inside the wizard's outlet. */
export function GuidePhasePage({ guide, basePath, os }: Props) {
  const { phaseId }: { phaseId: string } = useParams({
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore route is not in the standalone-mode router tree
    from: `${basePath}/$phaseId`,
  });
  // `?step=<id>` opens that step instead of the first, for links into the guide.
  const { step }: { step?: string } = useSearch({ strict: false });
  const phase = forOs(guide.phases, os)[Number(phaseId) - 1];

  if (!phase) return <div>Invalid phase: {phaseId}</div>;

  return (
    <div className="max-w-5xl">
      <StepGuide
        key={phase.id}
        phase={phase}
        os={os}
        packageVariant={guide.packageVariant}
        openStep={step}
      />
    </div>
  );
}

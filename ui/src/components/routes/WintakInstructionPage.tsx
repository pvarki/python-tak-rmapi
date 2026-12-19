import { useTranslation } from "react-i18next";

import { InstructionPhase, InstructionsWizard } from "../InstructionWizard";

export const WintakInstructionPage = () => {
  const { t } = useTranslation("tak");

  const WINTAK_PHASES: InstructionPhase[] = [
    { id: 1, title: t("tabs.windows.wizard_title.phase1") },
    { id: 2, title: t("tabs.windows.wizard_title.phase2") },
    { id: 3, title: t("tabs.windows.wizard_title.phase3") },
    { id: 4, title: t("tabs.windows.wizard_title.phase4") },
  ];

  return <InstructionsWizard phases={WINTAK_PHASES} basePath="/wintak" />;
};

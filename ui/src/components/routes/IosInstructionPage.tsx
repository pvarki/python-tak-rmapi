import { GuideInstructionPage } from "../instructions/guide/GuidePages";
import { TAK_AWARE_GUIDE } from "../instructions/takaware/takAwareGuide";

/** TAK Aware instructions. */
export const IosInstructionPage = () => (
  <GuideInstructionPage guide={TAK_AWARE_GUIDE} basePath="/ios" />
);

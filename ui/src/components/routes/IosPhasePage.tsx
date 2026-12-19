import { GuidePhasePage } from "../instructions/guide/GuidePages";
import { TAK_AWARE_GUIDE } from "../instructions/takaware/takAwareGuide";

export const IosPhasePage = () => (
  <GuidePhasePage guide={TAK_AWARE_GUIDE} basePath="/ios" />
);

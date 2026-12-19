import { GuideInstructionPage } from "../instructions/guide/GuidePages";
import { TAKX_GUIDE } from "../instructions/takx/takxGuide";

import type { DesktopOs } from "@/lib/detectPlatform";

/** TAKX instructions; Windows and Linux share the phases. */
export const DesktopInstructionPage = ({ os }: { os: DesktopOs }) => (
  <GuideInstructionPage guide={TAKX_GUIDE} basePath={`/${os}`} os={os} />
);

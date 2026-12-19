import { GuidePhasePage } from "../instructions/guide/GuidePages";
import { TAKX_GUIDE } from "../instructions/takx/takxGuide";

import type { DesktopOs } from "@/lib/detectPlatform";

export const DesktopPhasePage = ({ os }: { os: DesktopOs }) => (
  <GuidePhasePage guide={TAKX_GUIDE} basePath={`/${os}`} os={os} />
);

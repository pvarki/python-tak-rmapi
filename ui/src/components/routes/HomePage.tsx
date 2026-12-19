import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";

import { OnboardingHandler } from "../instructions/onboarding/OnboardingHandler";
import { PlatformSelect } from "../PlatformSelect";
import { AndroidTab } from "../tabs/AndroidTab";
import { DesktopTab } from "../tabs/DesktopTab";
import { IosTab } from "../tabs/IosTab";
import { TrackerTab } from "../tabs/TrackerTab";

import { TAK_AWARE_GUIDE } from "@/components/instructions/takaware/takAwareGuide";
import { TAKX_GUIDE } from "@/components/instructions/takx/takxGuide";
import { detectPlatform, Platform } from "@/lib/detectPlatform";

const platformToVariant: Record<Platform, string> = {
  [Platform.Android]: "atak",
  [Platform.iOS]: TAK_AWARE_GUIDE.packageVariant,
  [Platform.Windows]: TAKX_GUIDE.packageVariant,
  [Platform.Linux]: TAKX_GUIDE.packageVariant,
  [Platform.Tracker]: "tak-tracker",
};

const PRODUCT_SHORTNAME = "tak";

export const HomePage = () => {
  const defaultPlatform = useMemo(() => detectPlatform(), []);
  const [platform, setPlatform] = useState<Platform>(defaultPlatform);

  const { t } = useTranslation(PRODUCT_SHORTNAME);

  const currentTab = useMemo(() => {
    switch (platform) {
      case Platform.Android:
        return <AndroidTab variant={platformToVariant[Platform.Android]} />;
      case Platform.iOS:
        return <IosTab variant={platformToVariant[Platform.iOS]} />;
      case Platform.Windows:
        return (
          <DesktopTab
            os="windows"
            variant={platformToVariant[Platform.Windows]}
          />
        );
      case Platform.Linux:
        return (
          <DesktopTab os="linux" variant={platformToVariant[Platform.Linux]} />
        );
      case Platform.Tracker:
        return <TrackerTab variant={platformToVariant[Platform.Tracker]} />;
      default:
        return null;
    }
  }, [platform]);

  return (
    <div className="max-w-3xl mx-auto p-4">
      <div>
        <h1 className="text-2xl font-bold text-center">{t("intro.title")}</h1>
        <div className="text-muted-foreground text-center mt-2">
          <p>{t("intro.description")}</p>
        </div>
      </div>

      <div className="mt-8 font-black">
        <p className="text-center">{t("platform.choose")}</p>
        <div className="w-full mt-2">
          <PlatformSelect value={platform} onChange={setPlatform} />

          <div className="mt-4">{currentTab}</div>
        </div>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <OnboardingHandler />
        </div>
      </div>
    </div>
  );
};

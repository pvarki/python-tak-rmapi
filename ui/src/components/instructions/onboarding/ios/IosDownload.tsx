import { useTranslation } from "react-i18next";

import { TAK_AWARE_GUIDE } from "@/components/instructions/takaware/takAwareGuide";
import { OpenInAppButton } from "@/components/OpenInAppButton";
import { ATAK_IMPORT_LINK } from "@/lib/importLinks";
import { TAK_AWARE_APP_STORE_URL } from "@/lib/storeLinks";

/** The front page's Open in TAK Aware button. */
export const TakAwareOpen = () => (
  <OpenInAppButton
    variant={TAK_AWARE_GUIDE.packageVariant}
    importLink={ATAK_IMPORT_LINK}
    textKey="tabs.ios.open_takaware"
  />
);

export const IosDownload = () => {
  const { t } = useTranslation("tak");

  return (
    <div className="flex justify-center">
      <a
        href={TAK_AWARE_APP_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex flex-col items-center gap-2 focus:outline-none"
      >
        <img
          src="/ui/tak/download-buttons/ios/app-store-badge.svg"
          width={150}
          alt=""
          className="rounded-md cursor-pointer transition-all
                    group-hover:scale-105
                    group-hover:shadow-lg
                    focus-visible:ring-2
                    focus-visible:ring-primary-light"
        />

        <span className="text-sm font-medium text-primary-light group-hover:underline">
          {t("onboarding.ios.downloadFromAppStore") ||
            "Download from App Store"}
        </span>
      </a>
    </div>
  );
};

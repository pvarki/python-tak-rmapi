import { useTranslation } from "react-i18next";

import { TAK_AWARE_APP_STORE_URL } from "@/lib/storeLinks";

/** App Store badge linking to TAK Aware. */
export function TakAwareStoreBadge() {
  const { t } = useTranslation("tak");

  return (
    <a
      href={TAK_AWARE_APP_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex"
    >
      <img
        src="/ui/tak/download-buttons/ios/app-store-badge.svg"
        width={150}
        alt={t("onboarding.ios.downloadFromAppStore")}
      />
    </a>
  );
}

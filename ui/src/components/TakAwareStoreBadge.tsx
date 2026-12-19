import { useTranslation } from "react-i18next";

import { StoreBadge } from "./StoreBadge";

import { TAK_AWARE_APP_STORE_URL } from "@/lib/storeLinks";

/** App Store badge linking to TAK Aware. */
export function TakAwareStoreBadge() {
  const { t } = useTranslation("tak");

  return (
    <StoreBadge
      store="apple"
      href={TAK_AWARE_APP_STORE_URL}
      label={t("onboarding.ios.downloadFromAppStore")}
    />
  );
}

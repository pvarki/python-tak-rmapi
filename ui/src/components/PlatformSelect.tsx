import { Fragment } from "react";
import { useTranslation } from "react-i18next";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Platform } from "@/lib/detectPlatform";

interface PlatformOption {
  value: Platform;
  icons: string[];
  label: string;
}

const PLATFORM_OPTIONS: PlatformOption[] = [
  { value: Platform.Android, icons: ["android"], label: "platform.android" },
  { value: Platform.iOS, icons: ["apple"], label: "platform.ios" },
  { value: Platform.Windows, icons: ["windows"], label: "platform.windows" },
  { value: Platform.Linux, icons: ["linux"], label: "platform.linux" },
  {
    value: Platform.Tracker,
    icons: ["android", "apple"],
    label: "platform.tracker",
  },
];

interface Props {
  value: Platform;
  onChange: (platform: Platform) => void;
}

export function PlatformSelect({ value, onChange }: Props) {
  const { t } = useTranslation("tak");

  return (
    <Select value={value} onValueChange={(v) => onChange(v as Platform)}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={t("platform.select_placeholder")} />
      </SelectTrigger>
      <SelectContent>
        {PLATFORM_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.icons.map((icon, index) => (
              <Fragment key={icon}>
                {index > 0 && " / "}
                <img
                  src={`/ui/tak/${icon}.svg`}
                  className="h-4 inline"
                  alt=""
                />
              </Fragment>
            ))}{" "}
            {t(option.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

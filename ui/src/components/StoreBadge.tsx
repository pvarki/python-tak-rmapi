const BADGES = {
  apple: {
    src: "/ui/tak/download-buttons/ios/app-store-badge.svg",
    style: { height: 40 },
  },
  // The Google Play badge has a transparent margin built in.
  google: {
    src: "/ui/tak/download-buttons/android/googleplay.png",
    style: { height: 58, margin: -9 },
  },
} as const;

interface Props {
  store: keyof typeof BADGES;
  href: string;
  /** Names the app, for screen readers and as a tooltip. */
  label: string;
}

/** An app store's badge linking to one app. Sizes are inline: Deploy App's CSS has no classes for them. */
export function StoreBadge({ store, href, label }: Props) {
  const badge = BADGES[store];

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      className="inline-flex rounded-md"
    >
      <img
        src={badge.src}
        alt={label}
        style={{ ...badge.style, width: "auto" }}
      />
    </a>
  );
}

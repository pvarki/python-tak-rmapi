import type { DesktopOs } from "@/lib/detectPlatform";

/** Interactive parts a step can embed between its texts and images. */
export type GuideWidget =
  /** ZipButton for the guide's packageVariant. */
  | "client-package"
  /** TAKX installer for the page's OS, from the server's manifest. */
  | "takx-download"
  /** App Store badge linking to TAK Aware. */
  | "takaware-store"
  /** Open in TAK Aware: hands the packageVariant to TAK Aware through a short-lived link. */
  | "takaware-open";

/**
 * One block of a step, rendered in order.
 * - text: locale key of a paragraph; it may use <bold>…</bold>, <italic>…</italic>,
 *   <code>…</code> and {{callsign}}, the user's own callsign.
 * - image: absolute path under /ui/tak/. alt is a locale key; without it the
 *   alt text is the nearest text block above the image, else the step title.
 *   Desktop screenshots show at their own size (1:1 crops), at most the page
 *   width; phone: true shows a phone screenshot 300px wide.
 * - widget: an interactive part, see GuideWidget.
 */
export type GuideBlock =
  | { text: string }
  | { image: string; alt?: string; phone?: boolean }
  | { widget: GuideWidget };

export interface GuideStep {
  /** Unique within its phase; used as the accordion value. */
  id: string;
  /** Locale key of the accordion title. */
  title: string;
  /** Show only on these desktop operating systems; omit to show everywhere. */
  os?: DesktopOs[];
  blocks: GuideBlock[];
}

export interface GuidePhase {
  /** Unique within its guide; phases are numbered 1..n in the URL after the os filter. */
  id: string;
  /** Locale key of the wizard page title. */
  title: string;
  os?: DesktopOs[];
  steps: GuideStep[];
}

export interface Guide {
  /** Client package variant the "client-package" widget downloads. */
  packageVariant: string;
  phases: GuidePhase[];
}

export const forOs = <T extends { os?: DesktopOs[] }>(
  items: T[],
  os?: DesktopOs,
): T[] => items.filter((item) => !item.os || !os || item.os.includes(os));

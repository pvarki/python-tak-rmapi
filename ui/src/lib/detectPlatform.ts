export enum Platform {
  Android = "android",
  iOS = "ios",
  Windows = "windows",
  Linux = "linux",
  Tracker = "tracker",
}

/** Desktop operating systems that run TAKX. */
export type DesktopOs = "windows" | "linux";

export const detectPlatform = (): Platform => {
  if (typeof window === "undefined") return Platform.Android;

  const navWithOpera = window as Window & { opera?: string };
  const ua: string =
    window.navigator.userAgent ||
    window.navigator.vendor ||
    navWithOpera.opera ||
    "";

  if (/android/i.test(ua)) return Platform.Android;
  if (/iPad|iPhone|iPod/.test(ua)) return Platform.iOS;
  if (/Windows NT/.test(ua)) return Platform.Windows;
  // Android tablets in desktop mode and Chromebooks also say "X11; Linux";
  // only a desktop without touch gets TAKX for Linux.
  if (
    /Linux|X11/.test(ua) &&
    !/CrOS/.test(ua) &&
    window.navigator.maxTouchPoints === 0
  )
    return Platform.Linux;

  return Platform.Android;
};

import type { Guide } from "../guide/types";

// TAKX looks the same on Windows and Linux once it runs, so the in-app
// screenshots (taken on Linux) serve both. Only the install steps differ.
export const TAKX_GUIDE: Guide = {
  packageVariant: "atak",
  phases: [
    {
      id: "install",
      title: "guides.takx.install.title",
      steps: [
        {
          id: "download",
          title: "guides.takx.install.download.title",
          blocks: [
            { text: "guides.takx.install.download.text_1" },
            { widget: "takx-download" },
          ],
        },
        {
          id: "run-windows",
          title: "guides.takx.install.run.title",
          os: ["windows"],
          blocks: [
            { text: "guides.takx.install.run.windows_1" },
            { text: "guides.takx.install.run.windows_2" },
            { text: "guides.takx.install.run.windows_3" },
            { text: "guides.takx.install.run.windows_4" },
          ],
        },
        {
          id: "run-linux",
          title: "guides.takx.install.run.title",
          os: ["linux"],
          blocks: [
            { text: "guides.takx.install.run.linux_1" },
            { text: "guides.takx.install.run.linux_2" },
            { text: "guides.takx.install.run.linux_3" },
            { text: "guides.takx.install.run.linux_4" },
            { image: "/ui/tak/takx/linux-installer-graphics.webp" },
            { text: "guides.takx.install.run.linux_5" },
            { text: "guides.takx.install.run.linux_6" },
          ],
        },
      ],
    },
    {
      id: "connect",
      title: "guides.takx.connect.title",
      steps: [
        {
          id: "start-windows",
          title: "guides.takx.connect.start.title",
          os: ["windows"],
          blocks: [{ text: "guides.takx.connect.start.text_1" }],
        },
        {
          id: "start-linux",
          title: "guides.takx.connect.start.title",
          os: ["linux"],
          blocks: [
            { text: "guides.takx.connect.start.text_1" },
            { text: "guides.takx.connect.start.linux" },
          ],
        },
        {
          id: "callsign",
          title: "guides.takx.connect.callsign.title",
          blocks: [
            { text: "guides.takx.connect.callsign.text_1" },
            { text: "guides.takx.connect.callsign.text_2" },
            { image: "/ui/tak/takx/menu-settings.webp" },
            { text: "guides.takx.connect.callsign.text_3" },
            { image: "/ui/tak/takx/settings-my-preferences.webp" },
            { text: "guides.takx.connect.callsign.text_4" },
            { image: "/ui/tak/takx/my-callsign.webp" },
          ],
        },
        {
          id: "package",
          title: "guides.takx.connect.package.title",
          blocks: [
            { text: "guides.takx.connect.package.text_1" },
            { widget: "client-package" },
          ],
        },
        {
          id: "import",
          title: "guides.takx.connect.import.title",
          blocks: [
            { text: "guides.takx.connect.import.text_1" },
            { image: "/ui/tak/takx/tak-servers-import.webp" },
            { text: "guides.takx.connect.import.text_2" },
            { image: "/ui/tak/takx/import-file.webp" },
          ],
        },
        {
          id: "check",
          title: "guides.takx.connect.check.title",
          blocks: [
            { text: "guides.takx.connect.check.text_1" },
            { image: "/ui/tak/takx/tak-servers-connected.webp" },
            { text: "guides.takx.connect.check.text_2" },
            { image: "/ui/tak/takx/contacts.webp" },
            { text: "guides.takx.connect.check.text_3" },
          ],
        },
      ],
    },
    {
      id: "settings",
      title: "guides.takx.settings.title",
      steps: [
        {
          id: "location",
          title: "guides.takx.settings.location.title",
          blocks: [
            { text: "guides.takx.settings.location.text_1" },
            { text: "guides.takx.settings.location.text_2" },
            { image: "/ui/tak/takx/location-provider.webp" },
            { text: "guides.takx.settings.location.text_3" },
            { image: "/ui/tak/takx/fixed-location.webp" },
            { text: "guides.takx.settings.location.text_4" },
            { image: "/ui/tak/takx/self-widget.webp" },
          ],
        },
        {
          id: "units",
          title: "guides.takx.settings.units.title",
          blocks: [
            { text: "guides.takx.settings.units.text_1" },
            { image: "/ui/tak/takx/unit-prefs.webp" },
          ],
        },
        {
          id: "maps",
          title: "guides.takx.settings.maps.title",
          blocks: [
            { text: "guides.takx.settings.maps.text_1" },
            { image: "/ui/tak/takx/maps-favorites.webp" },
            { text: "guides.takx.settings.maps.text_2" },
          ],
        },
      ],
    },
    {
      id: "datasync",
      title: "guides.takx.datasync.title",
      steps: [
        {
          id: "open",
          title: "guides.takx.datasync.open.title",
          blocks: [
            { text: "guides.takx.datasync.open.text_1" },
            { image: "/ui/tak/takx/toolbar-data-sync.webp" },
          ],
        },
        {
          id: "subscribe",
          title: "guides.takx.datasync.subscribe.title",
          blocks: [
            { text: "guides.takx.datasync.subscribe.text_1" },
            { image: "/ui/tak/takx/data-sync-list.webp" },
            { text: "guides.takx.datasync.subscribe.text_2" },
            { image: "/ui/tak/takx/download-feed.webp" },
            { text: "guides.takx.datasync.subscribe.text_3" },
            { image: "/ui/tak/takx/data-sync-subscribed.webp" },
            { text: "guides.takx.datasync.subscribe.text_4" },
          ],
        },
      ],
    },
  ],
};

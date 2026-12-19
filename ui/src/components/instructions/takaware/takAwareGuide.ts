import type { Guide } from "../guide/types";

export const TAK_AWARE_GUIDE: Guide = {
  packageVariant: "atak",
  phases: [
    {
      id: "install",
      title: "guides.takaware.install.title",
      steps: [
        {
          id: "app",
          title: "guides.takaware.install.app.title",
          blocks: [
            { text: "guides.takaware.install.app.text_1" },
            { widget: "takaware-store" },
            { text: "guides.takaware.install.app.text_2" },
          ],
        },
      ],
    },
    {
      id: "setup",
      title: "guides.takaware.setup.title",
      steps: [
        {
          id: "location",
          title: "guides.takaware.setup.location.title",
          blocks: [
            { text: "guides.takaware.setup.location.text_1" },
            { image: "/ui/tak/takaware/location-prompt.webp", phone: true },
            { text: "guides.takaware.setup.location.text_2" },
            { image: "/ui/tak/takaware/always-prompt.webp", phone: true },
          ],
        },
        {
          id: "user",
          title: "guides.takaware.setup.user.title",
          blocks: [
            { text: "guides.takaware.setup.user.text_1" },
            { text: "guides.takaware.setup.user.text_2" },
            { image: "/ui/tak/takaware/user-info.webp", phone: true },
          ],
        },
        {
          id: "finish",
          title: "guides.takaware.setup.finish.title",
          blocks: [
            { text: "guides.takaware.setup.finish.text_1" },
            { image: "/ui/tak/takaware/connect-to-server.webp", phone: true },
            { text: "guides.takaware.setup.finish.text_2" },
          ],
        },
      ],
    },
    {
      id: "connect",
      title: "guides.takaware.connect.title",
      steps: [
        {
          id: "link",
          title: "guides.takaware.connect.link.title",
          blocks: [
            { text: "guides.takaware.connect.link.text_1" },
            { widget: "takaware-open" },
            { text: "guides.takaware.connect.link.text_2" },
            { text: "guides.takaware.connect.link.text_3" },
            { image: "/ui/tak/takaware/import-success.webp", phone: true },
            { text: "guides.takaware.connect.link.text_4" },
          ],
        },
        {
          id: "file",
          title: "guides.takaware.connect.file.title",
          blocks: [
            { text: "guides.takaware.connect.file.text_1" },
            { widget: "client-package" },
            { text: "guides.takaware.connect.file.text_2" },
            { image: "/ui/tak/takaware/files-downloads.webp", phone: true },
            { text: "guides.takaware.connect.file.text_3" },
            { text: "guides.takaware.connect.file.text_4" },
          ],
        },
      ],
    },
    {
      id: "use",
      title: "guides.takaware.use.title",
      steps: [
        {
          id: "connection",
          title: "guides.takaware.use.connection.title",
          blocks: [
            { text: "guides.takaware.use.connection.text_1" },
            { image: "/ui/tak/takaware/map-connected.webp", phone: true },
            { text: "guides.takaware.use.connection.text_2" },
          ],
        },
        {
          id: "units",
          title: "guides.takaware.use.units.title",
          blocks: [
            { text: "guides.takaware.use.units.text_1" },
            { image: "/ui/tak/takaware/status-mgrs.webp", phone: true },
          ],
        },
        {
          id: "settings",
          title: "guides.takaware.use.settings.title",
          blocks: [
            { text: "guides.takaware.use.settings.text_1" },
            { image: "/ui/tak/takaware/settings.webp", phone: true },
            { text: "guides.takaware.use.settings.text_2" },
            { image: "/ui/tak/takaware/map-options.webp", phone: true },
          ],
        },
      ],
    },
    {
      id: "datasync",
      title: "guides.takaware.datasync.title",
      steps: [
        {
          id: "subscribe",
          title: "guides.takaware.datasync.subscribe.title",
          blocks: [
            { text: "guides.takaware.datasync.subscribe.text_1" },
            { image: "/ui/tak/takaware/data-sync-list.webp", phone: true },
            { text: "guides.takaware.datasync.subscribe.text_2" },
            { image: "/ui/tak/takaware/feed-detail.webp", phone: true },
            { text: "guides.takaware.datasync.subscribe.text_3" },
            { image: "/ui/tak/takaware/feed-subscribed.webp", phone: true },
          ],
        },
      ],
    },
  ],
};

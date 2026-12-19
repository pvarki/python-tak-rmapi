import type { Guide } from "../guide/types";

// TODO-CONTENT: placeholder phase. Replace it with the TAK Aware phases written
// from real screenshots (images under /ui/tak/takaware/, phone: true).
export const TAK_AWARE_GUIDE: Guide = {
  packageVariant: "itak",
  phases: [
    {
      id: "install",
      title: "guides.takaware.install.title",
      steps: [
        {
          id: "app",
          title: "guides.takaware.install.app.title",
          blocks: [{ text: "guides.takaware.install.app.text" }],
        },
        {
          id: "package",
          title: "guides.takaware.install.package.title",
          blocks: [
            { text: "guides.takaware.install.package.text" },
            { widget: "client-package" },
          ],
        },
      ],
    },
  ],
};

import type { Guide } from "../guide/types";

// TODO-CONTENT: placeholder phase. Replace it with the TAKX phases written from
// real screenshots (images under /ui/tak/takx/). Steps that differ between
// Windows and Linux carry `os`; everything else is shared by both.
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
            { text: "guides.takx.install.download.text" },
            { widget: "takx-download" },
            { widget: "client-package" },
          ],
        },
        {
          id: "install-windows",
          title: "guides.takx.install.run.title",
          os: ["windows"],
          blocks: [{ text: "guides.takx.install.run.windows" }],
        },
        {
          id: "install-linux",
          title: "guides.takx.install.run.title",
          os: ["linux"],
          blocks: [{ text: "guides.takx.install.run.linux" }],
        },
      ],
    },
  ],
};

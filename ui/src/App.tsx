import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { AndroidInstructionPage } from "./components/routes/AndroidInstructionPage";
import { AndroidPhasePage } from "./components/routes/AndroidPhasePage";
import { HomePage } from "./components/routes/HomePage";
import { IosInstructionPage } from "./components/routes/IosInstructionPage";
import { IosPhasePage } from "./components/routes/IosPhasePage";
import { WindowsInstructionPage } from "./components/routes/WindowsInstructionPage";
import { WindowsPhasePage } from "./components/routes/WindowsPhasePage";
import { Spinner } from "./components/ui/spinner";
import {
  DEFAULT_DOWNLOADS_BASE_URL,
  MetaData,
  MetadataProvider,
} from "./hooks/use-metadata";
import enLang from "./locales/en.json";
import fiLang from "./locales/fi.json";
import svLang from "./locales/sv.json";

const RootLayoutComponent = () => (
  <div className="max-w-5xl mx-auto p-6">
    <Outlet />
  </div>
);

const rootRoute = createRootRoute({
  component: RootLayoutComponent,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});

//Android
const androidRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/android",
  component: AndroidInstructionPage,
});

const androidPhaseRoute = createRoute({
  getParentRoute: () => androidRoute,
  path: "$phaseId",
  component: AndroidPhasePage,
});

//Ios
const iosRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ios",
  component: IosInstructionPage,
});

const iosPhaseRoute = createRoute({
  getParentRoute: () => iosRoute,
  path: "$phaseId",
  component: IosPhasePage,
});

//Windows
const windowsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/windows",
  component: WindowsInstructionPage,
});

const windowsPhaseRoute = createRoute({
  getParentRoute: () => windowsRoute,
  path: "$phaseId",
  component: WindowsPhasePage,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  androidRoute,
  androidPhaseRoute,
  iosRoute,
  iosPhaseRoute,
  windowsPhaseRoute,
  windowsRoute,
]);

interface Props {
  data: unknown;
  meta: MetaData;
}

const PRODUCT_SHORTNAME = "tak";

export default function App({ meta }: Props) {
  const [ready, setReady] = useState(false);
  const [atakAutoImport, setAtakAutoImport] = useState(true);
  const [downloadsBaseUrl, setDownloadsBaseUrl] = useState(
    DEFAULT_DOWNLOADS_BASE_URL,
  );

  const { i18n } = useTranslation(PRODUCT_SHORTNAME);
  const router = useMemo(
    () => createRouter({ routeTree, basepath: "/product/tak" }),
    [],
  );

  useEffect(() => {
    async function load() {
      // Load whatever languages the product supports (recommended: en/fi/sv).
      // English is the only requirement due to it being the fallback language frontend.
      i18n.addResourceBundle("en", PRODUCT_SHORTNAME, enLang);
      i18n.addResourceBundle("fi", PRODUCT_SHORTNAME, fiLang);
      i18n.addResourceBundle("sv", PRODUCT_SHORTNAME, svLang);

      await i18n.loadNamespaces(PRODUCT_SHORTNAME);

      // The container writes this file at start, see docker/entrypoint.sh.
      // Without it the UI keeps every feature.
      try {
        const response = await fetch("/ui/tak/config.json", {
          cache: "no-store",
        });
        if (response.ok) {
          const config = (await response.json()) as {
            atakAutoImport?: boolean;
            downloadsBaseUrl?: string;
          };
          setAtakAutoImport(config.atakAutoImport !== false);
          if (config.downloadsBaseUrl) {
            setDownloadsBaseUrl(config.downloadsBaseUrl);
          }
        }
      } catch (error) {
        console.warn("Could not read the UI config, using defaults:", error);
      }

      setReady(true);
    }

    void load();
  }, [i18n]);

  const metaWithConfig = useMemo(
    () => ({ ...meta, atakAutoImport, downloadsBaseUrl }),
    [meta, atakAutoImport, downloadsBaseUrl],
  );

  if (!ready) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Spinner className="size-6" />
        <span className="ml-2">Loading...</span>
      </div>
    );
  }

  return (
    <MetadataProvider meta={metaWithConfig}>
      <RouterProvider router={router} />
    </MetadataProvider>
  );
}

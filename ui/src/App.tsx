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
import { DesktopInstructionPage } from "./components/routes/DesktopInstructionPage";
import { DesktopPhasePage } from "./components/routes/DesktopPhasePage";
import { HomePage } from "./components/routes/HomePage";
import { IosInstructionPage } from "./components/routes/IosInstructionPage";
import { IosPhasePage } from "./components/routes/IosPhasePage";
import { ItakInstructionPage } from "./components/routes/ItakInstructionPage";
import { ItakPhasePage } from "./components/routes/ItakPhasePage";
import { WintakInstructionPage } from "./components/routes/WintakInstructionPage";
import { WintakPhasePage } from "./components/routes/WintakPhasePage";
import { Spinner } from "./components/ui/spinner";
import { MetaData, MetadataProvider } from "./hooks/use-metadata";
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

//TAK Aware on iOS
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

//iTAK, the alternative on iOS
const itakRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/itak",
  component: ItakInstructionPage,
});

const itakPhaseRoute = createRoute({
  getParentRoute: () => itakRoute,
  path: "$phaseId",
  component: ItakPhasePage,
});

//TAKX on Windows
const windowsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/windows",
  component: () => <DesktopInstructionPage os="windows" />,
});

const windowsPhaseRoute = createRoute({
  getParentRoute: () => windowsRoute,
  path: "$phaseId",
  component: () => <DesktopPhasePage os="windows" />,
});

//TAKX on Linux
const linuxRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/linux",
  component: () => <DesktopInstructionPage os="linux" />,
});

const linuxPhaseRoute = createRoute({
  getParentRoute: () => linuxRoute,
  path: "$phaseId",
  component: () => <DesktopPhasePage os="linux" />,
});

//WinTAK
const wintakRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wintak",
  component: WintakInstructionPage,
});

const wintakPhaseRoute = createRoute({
  getParentRoute: () => wintakRoute,
  path: "$phaseId",
  component: WintakPhasePage,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  androidRoute,
  androidPhaseRoute,
  iosRoute,
  iosPhaseRoute,
  itakRoute,
  itakPhaseRoute,
  windowsRoute,
  windowsPhaseRoute,
  linuxRoute,
  linuxPhaseRoute,
  wintakRoute,
  wintakPhaseRoute,
]);

interface Props {
  data: unknown;
  meta: MetaData;
}

const PRODUCT_SHORTNAME = "tak";

export default function App({ meta }: Props) {
  const [ready, setReady] = useState(false);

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

      setReady(true);
    }

    void load();
  }, [i18n]);

  if (!ready) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Spinner className="size-6" />
        <span className="ml-2">Loading...</span>
      </div>
    );
  }

  return (
    <MetadataProvider meta={meta}>
      <RouterProvider router={router} />
    </MetadataProvider>
  );
}

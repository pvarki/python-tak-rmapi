import { createContext, useContext, ReactNode, useMemo } from "react";

// Client installers that the UI links to are under this address.
export const DEFAULT_DOWNLOADS_BASE_URL =
  "https://arkipublic.blob.core.windows.net/ohjelmistot";

export interface MetaData {
  theme: string;
  callsign: string;
  autoOpenGuides?: boolean;
  onDisableGuides?: () => void;
  // Set by App from /ui/tak/config.json, not by the host. Only false hides it.
  atakAutoImport?: boolean;
  // Also from the config file. App always sets it.
  downloadsBaseUrl?: string;
}

const MetaContext = createContext<MetaData | undefined>(undefined);

export const MetadataProvider = ({
  children,
  meta,
}: {
  children: ReactNode;
  meta: MetaData;
}) => {
  const value = useMemo(() => meta, [meta]);

  return <MetaContext.Provider value={value}>{children}</MetaContext.Provider>;
};

export const useMetadata = () => {
  const context = useContext(MetaContext);
  if (context === undefined) {
    throw new Error("useMetadata must be used within a MetadataProvider");
  }
  return context;
};

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useHydroSystemStore } from "../hooks/useHydroSystemStore";
import { useAuth } from "./authContext";

const HydroSystemContext = createContext<ReturnType<typeof useHydroSystemStore> | null>(null);

export const HydroSystemProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, hasModule } = useAuth();
  // No polling/401s when logged out, and no 403s for tenants without the hydro module.
  const enabled = isAuthenticated && hasModule('hydro');
  const value = useHydroSystemStore(enabled, enabled && hasModule('camera'));
  return <HydroSystemContext.Provider value={value}>{children}</HydroSystemContext.Provider>;
};

export const useHydroSystemContext = () => {
  const ctx = useContext(HydroSystemContext);
  if (!ctx) throw new Error("useHydroSystemContext must be used inside HydroSystemProvider");
  return ctx;
};
// src/contexts/jackpotContext.tsx
import { createContext, useContext } from "react";
import { useJackpot } from "../hooks/useJackpot";
import { useAuth } from "./authContext";

const JackpotContext = createContext<ReturnType<typeof useJackpot> | null>(null);

export const JackpotProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, hasModule } = useAuth();
  const jackpot = useJackpot(isAuthenticated && hasModule('jackpot'));
  return <JackpotContext.Provider value={jackpot}>{children}</JackpotContext.Provider>;
};

export const useJackpotContext = () => {
  const ctx = useContext(JackpotContext);
  if (!ctx) throw new Error("useJackpotContext must be used within JackpotProvider");
  return ctx;
};

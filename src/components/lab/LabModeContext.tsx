"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export type LabViewMode = "customer" | "lab";

const STORAGE_KEY = "dopeboy_lab_view_mode";

interface LabModeContextType {
  mode: LabViewMode;
  setMode: (mode: LabViewMode) => void;
  toggleMode: () => void;
  isCustomer: boolean;
  isLab: boolean;
}

const LabModeContext = createContext<LabModeContextType | null>(null);

interface LabModeProviderProps {
  children: React.ReactNode;
  defaultMode?: LabViewMode;
}

export function LabModeProvider({
  children,
  defaultMode = "customer",
}: LabModeProviderProps) {
  const [mode, setModeState] = useState<LabViewMode>(defaultMode);

  // Hydrate from localStorage safely on mount (client-only, prevents SSR hydration mismatch)
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "customer" || stored === "lab") {
        setModeState(stored);
      }
    } catch {
      // Storage unavailable (e.g. private browsing or sandboxed iframe)
    }
  }, []);

  const setMode = useCallback((newMode: LabViewMode) => {
    setModeState(newMode);
    try {
      window.localStorage.setItem(STORAGE_KEY, newMode);
      window.dispatchEvent(
        new CustomEvent("dopeboy:lab-mode-change", { detail: { mode: newMode } })
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleMode = useCallback(() => {
    setMode(mode === "customer" ? "lab" : "customer");
  }, [mode, setMode]);

  const value = {
    mode,
    setMode,
    toggleMode,
    isCustomer: mode === "customer",
    isLab: mode === "lab",
  };

  return (
    <LabModeContext.Provider value={value}>
      {children}
    </LabModeContext.Provider>
  );
}

export function useLabMode(): LabModeContextType {
  const context = useContext(LabModeContext);
  if (!context) {
    // Graceful fallback for isolated unit tests rendered without LabModeProvider
    return {
      mode: "lab",
      setMode: () => {},
      toggleMode: () => {},
      isCustomer: false,
      isLab: true,
    };
  }
  return context;
}

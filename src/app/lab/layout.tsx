import React from "react";
import { LabModeProvider } from "@/components/lab/LabModeContext";
import LabPersistentSwitcher from "@/components/lab/LabPersistentSwitcher";

export const metadata = {
  title: {
    default: "Dopeboy Lab & Staging Twin",
    template: "%s | Dopeboy Lab",
  },
  description:
    "Dual-plane proving ground and living staging twin for in-progress storefront architecture.",
};

export default function LabLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LabModeProvider defaultMode="customer">
      {children}
      <LabPersistentSwitcher />
    </LabModeProvider>
  );
}

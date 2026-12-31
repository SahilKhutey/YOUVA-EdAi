import type { ReactNode } from "react";
import RequireAuth from "@/app/components/RequireAuth";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}

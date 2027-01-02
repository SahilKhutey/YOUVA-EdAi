import type { ReactNode } from "react";
import RequireAuth from "@/app/components/RequireAuth";

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <RequireAuth roles={["TEACHER", "ADMIN"]}>{children}</RequireAuth>;
}

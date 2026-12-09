import type { ReactNode } from "react";
import { auth } from "@/lib/auth";
import { AppShell } from "@/components/layout/app-shell";
import { PublicLayout } from "@/components/layout/public-layout";

/**
 * Renders a shared informational route inside AppShell when the user is
 * authenticated so they remain in the workspace sidebar, or PublicLayout
 * for unauthenticated visitors.
 */
export async function AdaptiveLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  if (session?.user) {
    return <AppShell user={session.user}>{children}</AppShell>;
  }

  return <PublicLayout>{children}</PublicLayout>;
}

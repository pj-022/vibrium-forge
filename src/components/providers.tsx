"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { Topbar } from "@/components/layout/topbar";
import { DemoDirector } from "@/components/demo/demo-director";
import { Heartbeat } from "@/components/demo/heartbeat";
import { useForgeStore } from "@/lib/store";

function AppShell({ children }: { children: React.ReactNode }) {
  const demoActive = useForgeStore((s) => s.demoActive);

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar />
      <main className={demoActive ? "flex-1 pb-20" : "flex-1 pb-8"}>{children}</main>
      <DemoDirector />
      <Heartbeat />
    </div>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppShell>{children}</AppShell>
      <Toaster position="bottom-right" richColors closeButton />
    </QueryClientProvider>
  );
}

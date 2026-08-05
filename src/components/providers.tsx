"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { Topbar } from "@/components/layout/topbar";
import { DemoDirector } from "@/components/demo/demo-director";
import { Heartbeat } from "@/components/demo/heartbeat";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col">
        <Topbar />
        <main className="flex-1">{children}</main>
        <DemoDirector />
        <Heartbeat />
      </div>
      <Toaster position="bottom-right" richColors />
    </QueryClientProvider>
  );
}

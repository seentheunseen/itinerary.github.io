import type { ReactNode } from "react";
import { ConfirmProvider } from "@/components/confirm";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider delayDuration={300}>
      <ConfirmProvider>
        <ErrorBoundary>{children}</ErrorBoundary>
        <Toaster position="bottom-center" className="max-sm:mb-16" />
      </ConfirmProvider>
    </TooltipProvider>
  );
}

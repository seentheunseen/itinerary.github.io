import type { ReactNode } from "react";
import { ConfirmProvider } from "@/components/confirm";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider delayDuration={300}>
      <ConfirmProvider>
        {children}
        <Toaster position="bottom-center" className="max-sm:mb-16" />
      </ConfirmProvider>
    </TooltipProvider>
  );
}

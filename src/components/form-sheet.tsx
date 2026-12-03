// Add/edit form container: a centred dialog on larger screens, a bottom sheet
// on phones. Clicking outside does not close it (as before), so a stray tap
// can't throw away what was typed; Escape, Cancel and the close button do.
import type { FormEvent, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-media-query";

interface FormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  submitLabel: string;
  submitting?: boolean;
  onSubmit: () => void;
  children: ReactNode;
}

export function FormSheet({ open, onOpenChange, title, description, submitLabel, submitting, onSubmit, children }: FormSheetProps) {
  const isMobile = useIsMobile();
  const handle = (e: FormEvent) => {
    e.preventDefault();
    if (!submitting) onSubmit();
  };
  const submit = (
    <Button type="submit" size="lg" disabled={submitting} className="max-sm:h-11">
      {submitting && <Loader2 className="animate-spin" aria-hidden />}
      {submitLabel}
    </Button>
  );
  const cancel = (
    <Button type="button" variant="outline" size="lg" className="max-sm:h-11" onClick={() => onOpenChange(false)}>
      Cancel
    </Button>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={false}>
        <DrawerContent className="max-h-[92svh]">
          <form onSubmit={handle} className="flex min-h-0 flex-1 flex-col" noValidate>
            <DrawerHeader className="text-left">
              <DrawerTitle className="text-lg">{title}</DrawerTitle>
              {description ? <DrawerDescription>{description}</DrawerDescription> : <DrawerDescription className="sr-only">{title}</DrawerDescription>}
            </DrawerHeader>
            <div className="grid gap-4 overflow-x-hidden overflow-y-auto px-4 pb-2">{children}</div>
            <DrawerFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
              {submit}
              {cancel}
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-x-hidden overflow-y-auto sm:max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
        <form onSubmit={handle} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle className="text-xl">{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
          </DialogHeader>
          <div className="grid gap-4">{children}</div>
          <DialogFooter>
            {cancel}
            {submit}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

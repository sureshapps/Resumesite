import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

/** The browser's own dialog: it holds the keyboard inside, closes with Escape and gives the focus back. */
export function Dialog({ label, onClose, side, children }: Readonly<{ label: string; onClose?: () => void; side?: boolean; children: ReactNode }>) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      className={cn(
        "bg-white p-0 text-neutral-950 shadow-2xl backdrop:bg-neutral-950/40",
        side ? "m-0 ml-auto h-dvh max-h-none w-full max-w-xl open:flex open:flex-col" : "m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl",
      )}
    >
      {children}
    </dialog>
  );
}

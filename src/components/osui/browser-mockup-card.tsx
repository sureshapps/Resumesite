// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type SVGProps,
} from "react";

import { cn } from "@/lib/cn";


function DuotoneArrowIcon({
  direction = "left",
  className,
  ...props
}: SVGProps<SVGSVGElement> & { direction?: "left" | "right" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className={cn(direction === "right" && "scale-x-[-1]", className)}
      {...props}
    >
      <path
        d="M14.25 9H5.25"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path
        d="M8.75 5.25L5 9L8.75 12.75"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}




type BrowserMockupCardProps = Readonly<
  ComponentPropsWithoutRef<"div"> & {
    domain?: string;
    path?: string;
    viewportClassName?: string;
    onBack?: () => void;
    onForward?: () => void;
    children?: ReactNode;
  }
>;

export const BrowserMockupCard = forwardRef<
  HTMLDivElement,
  BrowserMockupCardProps
>(
  (
    {
      className,
      domain = "opensourceui.in",
      path = "/components",
      viewportClassName,
      onBack,
      onForward,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        data-slot="laptop-mockup-card"
        className={cn("mx-auto w-full max-w-5xl font-sans", className)}
        {...props}
      >
        <div className="group/browser relative flex w-full flex-col rounded-[24px] bg-stone-100/80 p-2 ring-1 ring-stone-950/[0.05] backdrop-blur-md md:p-2.5">
          <div className="grid h-10 shrink-0 grid-cols-[auto_1fr_auto] items-center gap-3 px-2.5 pb-1.5 select-none md:h-11 md:px-3 md:pb-2">
            <div className="flex items-center gap-2 sm:gap-3.5">
              <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-stone-300/90 transition-colors duration-200 group-hover/browser:bg-[#FF5F57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-stone-300/90 transition-colors duration-200 group-hover/browser:bg-[#FEBC2E]" />
                <span className="h-2.5 w-2.5 rounded-full bg-stone-300/90 transition-colors duration-200 group-hover/browser:bg-[#28C840]" />
              </div>

              <div className="flex items-center gap-0.5 text-stone-500">
                
                <button
                  type="button"
                  aria-label="Previous page"
                  onClick={onBack}
                  disabled={!onBack}
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg hover:bg-stone-950/[0.045] hover:text-stone-800 disabled:cursor-default disabled:opacity-40"
                >
                  <DuotoneArrowIcon direction="left" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next page"
                  onClick={onForward}
                  disabled={!onForward}
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg hover:bg-stone-950/[0.045] hover:text-stone-800 disabled:cursor-default disabled:opacity-40"
                >
                  <DuotoneArrowIcon direction="right" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex justify-center">
              <div className="flex h-7.5 w-full max-w-md items-center justify-center gap-2 rounded-[10px] bg-white/95 px-2.5 text-xs">
                <div className="flex min-w-0 items-center truncate tracking-tight">
                  <span className="truncate font-medium text-stone-700">
                    {domain}
                  </span>
                  {path ? (
                    <span className="truncate font-normal text-stone-400">
                      {path}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-0.5 text-stone-500">
              
              
              
            </div>
          </div>

          <div
            className={cn(
              "relative flex min-h-[320px] w-full flex-col overflow-hidden rounded-[16px] bg-white md:min-h-[440px]",
              viewportClassName,
            )}
          >
            {children}
          </div>
        </div>
      </div>
    );
  },
);

BrowserMockupCard.displayName = "BrowserMockupCard";

// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
import {
  forwardRef,
  useEffect,
  useState,
  type ComponentPropsWithoutRef,
} from "react";

import { cn } from "@/lib/cn";
import { klNow } from "@/lib/content";

const IOS_RED = "#D7261C";
const IOS_LABEL = "#6B6B70";

export type IosCalenderWidgetProps = Readonly<ComponentPropsWithoutRef<"div">>;

// iOS-style calendar tile: weekday on top, day + month at the bottom.
export const IosCalenderWidget = forwardRef<
  HTMLDivElement,
  IosCalenderWidgetProps
>(({ className, ...props }, ref) => {
  // Start as null so the first paint matches SSR; date only changes once per minute.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(klNow());
    update();
    const timer = globalThis.setInterval(update, 60_000);
    return () => globalThis.clearInterval(timer);
  }, []);

  const weekday = now
    ? now.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()
    : "";
  const day = now ? now.getDate() : 0;
  const month = now ? now.toLocaleDateString("en-US", { month: "long" }) : "";

  return (
    <div
      ref={ref}
      data-slot="ios-calender-widget"
      className={cn(
        "flex aspect-square w-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-neutral-100 bg-white p-3 font-sans shadow-lg shadow-black/5 select-none",
        className,
      )}
      {...props}
    >
      {now ? (
        <div className="flex h-full flex-col opacity-100 transition-opacity duration-500 ease-out starting:opacity-0">
          <p
            className="text-[13px] leading-none font-semibold tracking-[-0.02em] transition-colors duration-300"
            style={{ color: IOS_RED }}
          >
            {weekday}
          </p>

          <div className="mt-auto flex min-w-0 flex-col @lg:flex-row @lg:items-baseline gap-1 @lg:gap-1.5">
            <p
              key={day}
              className="shrink-0 text-[26px] @lg:text-[38px] leading-none font-medium tracking-tighter text-black tabular-nums opacity-100 transition-all duration-500 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] starting:translate-y-1 starting:opacity-0"
            >
              {day}
            </p>
            <p
              className="pb-0.5 @lg:pb-1 text-[10px] @lg:text-[11px] leading-none font-normal tracking-[-0.01em]"
              style={{ color: IOS_LABEL }}
            >
              {month}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex h-full flex-col pt-0.5">
          <div className="h-3 w-9 rounded bg-neutral-100" aria-hidden />
          <div className="mt-auto flex items-baseline gap-1.5">
            <div className="h-12 w-10 rounded bg-neutral-100" aria-hidden />
            <div className="h-4 w-14 rounded bg-neutral-100" aria-hidden />
          </div>
        </div>
      )}
    </div>
  );
});

IosCalenderWidget.displayName = "IosCalenderWidget";

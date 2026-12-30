// Based on the tablet mockup from OpenSourceUI (https://opensourceui.in). See osui/LICENSE.
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * The gold tablet. Every measure is a share of the tablet's width, so it looks the same on a phone.
 * The screen grows with its content; `fit` keeps the whole tablet inside the window.
 */
export function Device({ fit, dock, children }: Readonly<{ fit: boolean; dock?: ReactNode; children: ReactNode }>) {
  return (
    <div
      className={cn(
        "device @container relative mx-auto w-full transition-[max-width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
        fit ? "max-w-[clamp(18rem,calc((100svh-9rem)*0.72),55rem)]" : "max-w-[61rem]",
      )}
    >
      <div aria-hidden="true" className="absolute inset-x-0 -top-[0.8cqw] h-[1.2cqw]">
        <i className="absolute left-[13%] h-full w-[9%] rounded-t-[0.5cqw] bg-[#d1ab3d]" />
        <i className="absolute left-[24%] h-full w-[9%] rounded-t-[0.5cqw] bg-[#d1ab3d]" />
        <i className="absolute right-[16%] h-full w-[16%] rounded-t-[0.5cqw] bg-[#d1ab3d]" />
      </div>
      <div className="relative rounded-[11cqw] bg-linear-to-b from-[#f6e29a] to-[#ecc95d] p-[1.15cqw] shadow-[0_3cqw_7cqw_-1cqw_rgba(0,0,0,0.28),0_0_0_1px_rgba(0,0,0,0.1)]">
        <div className="rounded-[9.9cqw] bg-black p-[1.5cqw]">
          <div className="screen-lines relative flex min-h-[134cqw] flex-col overflow-clip rounded-[8.4cqw]">
            {fit ? null : (
              <div aria-hidden="true" className="absolute top-[2.4cqw] left-1/2 z-20 flex size-[2cqw] min-h-2 min-w-2 -translate-x-1/2 items-center justify-center rounded-full bg-[#151517] ring-4 ring-black/5">
                <i className="size-1/3 rounded-full bg-[#3a4a5c]" />
              </div>
            )}
            {children}
            {dock ? <div className="pointer-events-none sticky bottom-3 z-40 mb-[3.5cqw] *:pointer-events-auto *:mx-auto *:w-fit">{dock}</div> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

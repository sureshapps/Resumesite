// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
// The electric scooter widget: the ride became the current job.
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/** A payment soundbox, the device rolled out in the current job. */
function Soundbox() {
  return (
    <svg viewBox="0 0 96 112" fill="none" aria-hidden="true" className="h-full w-full p-1 @sm:p-2">
      <ellipse cx="48" cy="99" rx="31" ry="4" fill="#000" opacity="0.1" />
      <path d="M18 24a10 10 0 0 1 10-10h40a10 10 0 0 1 10 10v66a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8Z" fill="#E0222B" />
      <path d="M66 14h2a10 10 0 0 1 10 10v66a8 8 0 0 1-8 8h-6a8 8 0 0 0 8-8V24a10 10 0 0 0-6-10Z" fill="#A8141C" />
      <rect x="25" y="22" width="38" height="38" rx="5" fill="#fff" />
      <path d="M30 27h10v10H30zM48 27h10v10H48zM30 45h10v10H30z" stroke="#171717" strokeWidth="3" />
      <path d="M46 45h4v4h-4zM54 45h4v4h-4zM50 51h4v4h-4zM43 38h3v3h-3zM43 29h2v4h-2z" fill="#171717" />
      {[70, 77, 84].map((y) => (
        <path key={y} d={`M30 ${y}h28`} stroke="#7D0D14" strokeWidth="3" strokeLinecap="round" />
      ))}
      <path d="M83 30c4 4 4 11 0 15M88 25c7 7 7 18 0 25" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function RoleStatCard({
  title,
  subtitle,
  stats,
  action,
  className,
}: Readonly<{ title: string; subtitle: string; stats: readonly { label: string; value: string }[]; action?: ReactNode; className?: string }>) {
  return (
    <section aria-label="Current job" className={cn("flex items-stretch gap-3.5 rounded-3xl border border-neutral-100 bg-white p-3 font-sans shadow-lg shadow-black/8", className)}>
      <div className="w-14 shrink-0 @sm:w-24 rounded-2xl bg-neutral-50"><Soundbox /></div>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-1">
        <div className="flex items-start justify-between gap-1 @sm:p-2">
          <div>
            <h2 className="text-base leading-tight font-bold text-neutral-900">{title}</h2>
            <p className="mt-0.5 text-[13px] text-neutral-500">{subtitle}</p>
          </div>
          {action}
        </div>
        <dl className="grid grid-cols-3 gap-1 border-t border-neutral-100 pt-2">
          {stats.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-[11px] text-neutral-500">{label}</dt>
              <dd className="text-[12.5px] font-semibold text-neutral-900">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

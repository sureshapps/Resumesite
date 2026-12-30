// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
// The GitHub contribution graph: each cell is one month at work instead of one day of commits.
import { useMemo, useState } from "react";

import { cn } from "@/lib/cn";
import { formatMonth, formatMonths, monthIndex, currentMonth, person, roles, totalMonths, trackMonths, type Role } from "@/lib/content";

const FIRST_YEAR = Number(roles.at(-1)!.start.slice(0, 4));
const LEAF = "rounded-tl-[45%] rounded-tr-[15%] rounded-br-[45%] rounded-bl-[15%]";
const COLOR = { Engineering: "bg-[#4E7858]", Design: "bg-[#C8684D]" } as const;

export function CareerGraphCard({ className, onOpen }: Readonly<{ className?: string; onOpen: (role: Role) => void }>) {
  const [active, setActive] = useState<{ month: string; role: Role } | null>(null);
  const cells = useMemo(() => {
    const end = monthIndex(currentMonth());
    const years = Number(currentMonth().slice(0, 4)) - FIRST_YEAR + 1;
    return Array.from({ length: years * 12 }, (_, index) => {
      const at = FIRST_YEAR * 12 + index;
      const month = `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
      const role = at > end ? undefined : roles.find((item) => at >= monthIndex(item.start) && at <= monthIndex(item.end ?? currentMonth()));
      return { month, role };
    });
  }, []);
  const columns = cells.length / 6;

  return (
    <section
      aria-label="Months worked"
      className={cn("rounded-[22px] bg-white px-5 py-4 font-sans shadow-[0_18px_48px_-18px_rgba(15,23,42,0.085),0_3px_12px_-3px_rgba(15,23,42,0.04),0_1px_2px_rgba(15,23,42,0.025)]", className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <p className="font-mono text-[11.5px] text-neutral-500">{person.handle ? `${person.handle}, since` : "Since"} {formatMonth(roles.at(-1)!.start)}</p>
          <h2 className="mt-0.5 flex items-baseline gap-1.5 text-[13px] font-normal text-neutral-500">
            <span className="text-[22px] leading-none font-semibold tracking-[-0.03em] text-neutral-950 tabular-nums">{totalMonths}</span>
            months at work
          </h2>
        </div>
        <p className="text-[12px] text-neutral-500" aria-hidden="true">
          {active ? `${formatMonth(active.month)}, ${active.role.shortName}` : `${roles.length} roles`}
        </p>
      </div>

      <div
        aria-hidden="true"
        onMouseLeave={() => setActive(null)}
        className="mt-3 grid grid-flow-col grid-rows-6 gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {cells.map(({ month, role }) => (
          <span
            key={month}
            onMouseEnter={() => setActive(role ? { month, role } : null)}
            onClick={() => role && onOpen(role)}
            className={cn(
              "aspect-square transition-opacity",
              LEAF,
              role ? cn("cursor-pointer", COLOR[role.track]) : "scale-[0.3] rounded-full bg-neutral-300",
              active && active.role !== role && "opacity-25",
            )}
          />
        ))}
      </div>
      <div aria-hidden="true" className="mt-1.5 grid font-mono text-[10px] text-neutral-500" style={{ gridTemplateColumns: `repeat(${columns / 2 / 4}, 1fr)` }}>
        {Array.from({ length: Math.ceil(columns / 8) }, (_, index) => (
          <span key={index}>{FIRST_YEAR + index * 4}</span>
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-neutral-600">
        {(["Engineering", "Design"] as const).map((track) => (
          <li key={track} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-2.5", LEAF, COLOR[track])} />
            {track}, {formatMonths(trackMonths(track))}
          </li>
        ))}
      </ul>
    </section>
  );
}

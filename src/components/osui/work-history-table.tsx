// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
// The billing and invoices table: invoices became jobs, and the receipt button opens the job.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { APPLE_EASE, ColumnsButton, HEAD_CELL, PILL_BUTTON, Segments, SortHeader, nextSort, type Sort } from "@/components/osui/table-parts";
import { cn } from "@/lib/cn";
import { formatMonths, monthIndex, monthsIn, period, type Role } from "@/lib/content";

type SortKey = "start" | "title" | "company" | "length";
const TRACKS = ["All", "Engineering", "Design"] as const;

const value: Record<SortKey, (role: Role) => string | number> = {
  start: (role) => monthIndex(role.start),
  title: (role) => role.title,
  company: (role) => role.company,
  length: monthsIn,
};

export function WorkHistoryTable({ roles, onOpen }: Readonly<{ roles: readonly Role[]; onOpen: (role: Role) => void }>) {
  const reducedMotion = Boolean(useReducedMotion());
  const [track, setTrack] = useState<(typeof TRACKS)[number]>("All");
  const [expanded, setExpanded] = useState(() => innerWidth >= 768);
  const [sort, setSort] = useState<Sort<SortKey> | null>(null);

  const rows = roles.filter((role) => track === "All" || role.track === track);
  if (sort) {
    const read = value[sort.key];
    rows.sort((a, b) => {
      const [x, y] = [read(a), read(b)];
      return (typeof x === "number" ? x - Number(y) : x.localeCompare(String(y))) * (sort.descending ? -1 : 1);
    });
  }
  const months = rows.reduce((sum, role) => sum + monthsIn(role), 0);
  const onSort = (key: SortKey) => setSort(nextSort(sort, key));

  return (
    <div className="font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-neutral-900">Work history</h2>
          <p aria-live="polite" className="mt-0.5 text-[13px] text-neutral-500">
            <span className="font-mono font-medium text-neutral-800">{formatMonths(months)}</span> across {rows.length} roles
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Segments label="Filter jobs by type" options={TRACKS} value={track} onChange={setTrack} />
          <ColumnsButton expanded={expanded} onToggle={() => setExpanded(!expanded)} />
        </div>
      </div>

      <div role="region" aria-label="Work history table" tabIndex={0} className="scrollbar-none overflow-x-auto rounded-xl">
        <table className="w-full border-collapse text-left text-[13px] whitespace-nowrap">
          <thead className="bg-[#fafafa]">
            <tr>
              <SortHeader column="title" label="Role" sort={sort} onSort={onSort} className="sticky left-0 z-10 bg-[#fafafa]" />
              <SortHeader column="start" label="Dates" sort={sort} onSort={onSort} />
              <th scope="col" className={HEAD_CELL}>Status</th>
              {expanded ? <SortHeader column="company" label="Company" sort={sort} onSort={onSort} /> : null}
              <SortHeader column="length" label="Length" sort={sort} onSort={onSort} />
              <th scope="col" className={cn(HEAD_CELL, "text-right")}>Details</th>
            </tr>
          </thead>
          <AnimatePresence initial={false} mode="wait">
            <motion.tbody
              key={track}
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15, ease: APPLE_EASE }}
              className="divide-y divide-neutral-100"
            >
              {rows.map((role) => (
                <tr key={role.id} className="group transition-colors hover:bg-[rgba(0,0,0,.02)]">
                  <th scope="row" className="sticky left-0 z-10 max-w-44 bg-white px-3 py-2.5 text-left font-medium whitespace-normal text-neutral-900 group-hover:bg-[#fafafa] @2xl:max-w-56">
                    {role.title}
                    {expanded ? null : <span className="block text-xs font-normal text-neutral-500">{role.shortName}</span>}
                  </th>
                  <td className="px-3 font-mono text-xs text-neutral-600">{period(role)}</td>
                  <td className="px-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                        role.end ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800",
                      )}
                    >
                      {role.end ? (role.note || "Completed") : "Current"}
                    </span>
                  </td>
                  {expanded ? <td className="max-w-60 min-w-40 px-3 py-2 whitespace-normal text-neutral-600">{role.company}</td> : null}
                  <td className="px-3 font-mono text-xs font-semibold text-neutral-900 tabular-nums">{formatMonths(monthsIn(role))}</td>
                  <td className="px-3 py-1.5 text-right">
                    <button type="button" onClick={() => onOpen(role)} aria-label={`Open ${role.title}, ${role.shortName}`} className={PILL_BUTTON}>
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </motion.tbody>
          </AnimatePresence>
        </table>
      </div>
    </div>
  );
}

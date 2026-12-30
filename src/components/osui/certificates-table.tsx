// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
// The team and permissions table: members became certificates, and the switch opens the details.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Fragment, useMemo, useState } from "react";

import { APPLE_EASE, ColumnsButton, GooeyLiquidSwitch, HEAD_CELL, PILL_BUTTON, SortHeader, nextSort, type Sort } from "@/components/osui/table-parts";
import { cn } from "@/lib/cn";
import type { Qualification } from "@/lib/content";

type SortKey = "name" | "area" | "issuer" | "year";

export interface CertificatesTableProps {
  rows: readonly Qualification[];
  /** Only needed if the rows are ever fetched. */
  status?: "ready" | "loading" | "error";
  onRetry?: () => void;
  pageSize?: number;
}

const AREA_STYLE: Record<string, string> = {
  AI: "bg-violet-50 text-violet-800",
  "Security and cloud": "bg-sky-50 text-sky-800",
  Professional: "bg-emerald-50 text-emerald-800",
  Analytics: "bg-amber-50 text-amber-800",
  Marketing: "bg-pink-50 text-pink-800",
};

/** Undated rows stay last in either direction. */
function compare(a: Qualification, b: Qualification, { key, descending }: Sort<SortKey>) {
  const direction = descending ? -1 : 1;
  if (key === "year") {
    if (a.year === null || b.year === null) return Number(a.year === null) - Number(b.year === null);
    return (a.year - b.year) * direction;
  }
  return a[key].localeCompare(b[key]) * direction;
}

const FIELD = "h-11 rounded-[10px] bg-neutral-100 px-3 text-base text-neutral-900 placeholder:text-neutral-500 @2xl:h-9 @2xl:text-[13px]";

export function CertificatesTable({ rows, status = "ready", onRetry, pageSize = 5 }: CertificatesTableProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("All");
  const [sort, setSort] = useState<Sort<SortKey> | null>(null);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(() => innerWidth >= 768);
  const [openIds, setOpenIds] = useState<readonly string[]>([]);

  const areas = useMemo(() => [...new Set(rows.map((row) => row.area))], [rows]);
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const found = rows.filter(
      (row) =>
        (area === "All" || row.area === area) &&
        [row.name, row.issuer, row.area, ...row.details].join(" ").toLowerCase().includes(needle),
    );
    return sort ? found.sort((a, b) => compare(a, b, sort)) : found;
  }, [rows, query, area, sort]);

  const start = page * pageSize;
  const pageRows = matches.slice(start, start + pageSize);
  const columns = expanded ? 5 : 3;
  const onSort = (key: SortKey) => {
    setSort(nextSort(sort, key));
    setPage(0);
  };
  const failed = status === "error";

  return (
    <div className="font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-neutral-900">Certificates</h2>
          <p className="mt-0.5 text-[13px] text-neutral-500">{rows.length} certificates in {areas.length} areas</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-1.5 @2xl:w-auto">
          <input
            type="search"
            name="certificate-search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
            placeholder="Search certificates"
            aria-label="Search certificates"
            className={cn(FIELD, "min-w-0 flex-1 basis-40 @2xl:w-44")}
          />
          <select
            name="certificate-area"
            aria-label="Filter certificates by area"
            value={area}
            onChange={(event) => {
              setArea(event.target.value);
              setPage(0);
            }}
            className={cn(FIELD, "cursor-pointer")}
          >
            <option value="All">All areas</option>
            {areas.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <ColumnsButton expanded={expanded} onToggle={() => setExpanded(!expanded)} />
        </div>
      </div>

      <div role="region" aria-label="Certificates table" tabIndex={0} className="scrollbar-none overflow-x-auto rounded-xl">
        <table aria-busy={status === "loading"} className="w-full border-collapse text-left text-[13px]">
          <thead className="bg-[#fafafa] whitespace-nowrap">
            <tr>
              <SortHeader column="name" label="Certificate" sort={sort} onSort={onSort} className="sticky left-0 z-10 bg-[#fafafa]" />
              {expanded ? <SortHeader column="issuer" label="Issued by" sort={sort} onSort={onSort} /> : null}
              {expanded ? <SortHeader column="area" label="Area" sort={sort} onSort={onSort} /> : null}
              <SortHeader column="year" label="Year" sort={sort} onSort={onSort} />
              <th scope="col" className={cn(HEAD_CELL, "text-right")}>Details</th>
            </tr>
          </thead>
          {status === "loading" ? (
            <tbody>
              {Array.from({ length: pageSize }, (_, index) => (
                <tr key={index}>
                  <td colSpan={columns} className="px-3 py-4">
                    <div className="h-4 rounded bg-neutral-100 motion-safe:animate-pulse" />
                  </td>
                </tr>
              ))}
            </tbody>
          ) : failed || pageRows.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={columns} role={failed ? "alert" : undefined} className="px-4 py-12 text-center">
                  <p className="text-base font-semibold text-neutral-900">{failed ? "The certificates did not load" : "No certificates match"}</p>
                  <p className="mt-1 text-neutral-500">
                    {failed ? "Check your connection, then load them again." : "Try a shorter word, or look through all of them."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (failed) return onRetry?.();
                      setQuery("");
                      setArea("All");
                    }}
                    className="mt-4 min-h-11 cursor-pointer rounded-xl bg-neutral-950 px-4 font-medium text-white"
                  >
                    {failed ? "Load again" : `Show all ${rows.length}`}
                  </button>
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody className="divide-y divide-neutral-100">
              {pageRows.map((row) => {
                const isOpen = openIds.includes(row.id);
                return (
                  <Fragment key={row.id}>
                    <tr className={cn("group transition-colors", isOpen ? "bg-[#f8fafe]" : "bg-white hover:bg-[#fafafa]")}>
                      <th
                        scope="row"
                        className={cn(
                          "sticky left-0 z-10 max-w-52 min-w-40 border-l-2 bg-inherit px-3 py-2.5 text-left font-medium text-neutral-900 @2xl:max-w-64",
                          isOpen ? "border-[#1d4ed8]" : "border-transparent",
                        )}
                      >
                        {row.name}
                        {expanded ? null : <span className="block text-xs font-normal text-neutral-500">{row.issuer}</span>}
                      </th>
                      {expanded ? <td className="max-w-52 min-w-36 px-3 text-neutral-600">{row.issuer}</td> : null}
                      {expanded ? (
                        <td className="px-3">
                          <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap", AREA_STYLE[row.area] ?? "bg-neutral-100 text-neutral-800")}>
                            {row.area}
                          </span>
                        </td>
                      ) : null}
                      <td className="px-3 font-mono text-xs text-neutral-600">{row.year ?? <span title="No date in the resume">–</span>}</td>
                      <td className="px-3 text-right">
                        <span className="inline-flex min-h-11 items-center">
                          <GooeyLiquidSwitch
                            checked={isOpen}
                            onChange={() => setOpenIds(isOpen ? openIds.filter((id) => id !== row.id) : [...openIds, row.id])}
                            label={`Show details for ${row.name}`}
                            reducedMotion={reducedMotion}
                          />
                        </span>
                      </td>
                    </tr>
                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.tr key="details" exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="bg-[#f8fafe]">
                          <td colSpan={columns} className="border-l-2 border-[#1d4ed8] p-0">
                            <motion.div
                              initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              transition={{ duration: 0.3, ease: APPLE_EASE }}
                              className="overflow-hidden"
                            >
                              <div className="max-w-[min(70ch,80cqw)] space-y-1.5 px-3 pb-4 text-sm leading-relaxed text-neutral-700">
                                {row.date ? <p className="text-neutral-500">{row.date}</p> : null}
                                {row.details.map((detail) => (
                                  <p key={detail}>{detail}</p>
                                ))}
                              </div>
                            </motion.div>
                          </td>
                        </motion.tr>
                      ) : null}
                    </AnimatePresence>
                  </Fragment>
                );
              })}
            </tbody>
          )}
        </table>
      </div>

      {status === "ready" && matches.length > 0 ? (
        <div className="flex flex-wrap items-center justify-end gap-2 pt-3">
          <p aria-live="polite" className="mr-1 text-[13px] text-neutral-500 tabular-nums">
            {start + 1}–{start + pageRows.length} of {matches.length} results
          </p>
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className={PILL_BUTTON}>Previous</button>
          <button type="button" disabled={start + pageSize >= matches.length} onClick={() => setPage(page + 1)} className={PILL_BUTTON}>Next</button>
        </div>
      ) : null}
    </div>
  );
}

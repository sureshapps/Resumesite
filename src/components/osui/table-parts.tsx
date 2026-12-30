// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
// Pieces shared by the billing and team tables.
import { motion } from "motion/react";
import { useId, useState } from "react";

import { cn } from "@/lib/cn";

export const APPLE_EASE = [0.32, 0.72, 0, 1] as const;
const SEGMENT_SPRING = { type: "spring", stiffness: 380, damping: 32, mass: 0.8 } as const;
export const HEAD_CELL = "px-3 text-[11px] font-semibold text-neutral-500 uppercase";
export const PILL_BUTTON =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] bg-neutral-100 px-3.5 text-xs font-medium text-neutral-800 transition hover:bg-neutral-200 active:scale-[0.97] disabled:cursor-default disabled:opacity-45 @2xl:min-h-9";

function DuotoneColumnsIcon({ expanded }: Readonly<{ expanded: boolean }>) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="3"
        width="12"
        height="10"
        rx="2"
        fill="currentColor"
        opacity="0.14"
      />
      {expanded ? (
        <path
          d="M13 3 9.5 6.5M9.5 3.5V6.5H12.5M3 13l3.5-3.5M6.5 12.5V9.5H3.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M9.5 6.5 13 3M10 3h3v3M6.5 9.5 3 13M6 13H3v-3"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function ColumnsButton({ expanded, onToggle }: Readonly<{ expanded: boolean; onToggle: () => void }>) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={!expanded}
      aria-label="Compact columns"
      title={expanded ? "Compact columns" : "Show all columns"}
      className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[9px] bg-neutral-100/90 text-neutral-600 transition-colors hover:bg-neutral-200/75 hover:text-neutral-900 @2xl:size-9"
    >
      <DuotoneColumnsIcon expanded={expanded} />
    </button>
  );
}

export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: Readonly<{ label: string; options: readonly T[]; value: T; onChange: (option: T) => void }>) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="inline-flex w-fit items-center gap-0.5 rounded-[10px] bg-neutral-100/80 p-1">
      {options.map((option) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={cn(
              "relative inline-flex h-9 cursor-pointer items-center rounded-[7px] px-3 text-xs transition-colors @2xl:h-7",
              active ? "font-semibold text-neutral-950" : "text-neutral-500 hover:text-neutral-800",
            )}
          >
            {active ? (
              <motion.span layoutId={id} transition={SEGMENT_SPRING} className="absolute inset-0 rounded-[7px] bg-white shadow-2xs" />
            ) : null}
            <span className="relative z-10">{option}</span>
          </button>
        );
      })}
    </div>
  );
}

export type Sort<K extends string> = { key: K; descending: boolean };

export function SortHeader<K extends string>({
  column,
  label,
  sort,
  onSort,
  className,
}: Readonly<{ column: K; label: string; sort: Sort<K> | null; onSort: (key: K) => void; className?: string }>) {
  const active = sort?.key === column;
  return (
    <th scope="col" aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"} className={cn(HEAD_CELL, className)}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          "inline-flex min-h-11 cursor-pointer items-center gap-1 uppercase hover:text-neutral-900 @2xl:min-h-10",
          active && "text-neutral-900",
        )}
      >
        {label}
        <svg
          viewBox="0 0 16 16"
          aria-hidden
          fill="none"
          className={cn("size-3 transition-[rotate,opacity] duration-200", active ? "opacity-100" : "opacity-0", active && sort.descending && "rotate-180")}
        >
          <path d="M8 13V3m0 0L4 7m4-4 4 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </th>
  );
}

export const nextSort = <K extends string>(sort: Sort<K> | null, key: K): Sort<K> => ({
  key,
  descending: sort?.key === key ? !sort.descending : false,
});

const GOOEY_THUMB = {
  blur: 2.6,
  matrix: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10",
  filterPad: 12,
  travel: 22,
  pressLean: 2.5,
} as const;
const LEAD_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 22,
  mass: 0.72,
};
const TRAIL_SPRING = {
  type: "spring" as const,
  stiffness: 255,
  damping: 23,
  mass: 0.95,
};

export function GooeyLiquidSwitch({
  checked,
  onChange,
  label,
  reducedMotion,
}: Readonly<{
  checked: boolean;
  onChange: () => void;
  label: string;
  reducedMotion: boolean;
}>) {
  const [pressed, setPressed] = useState(false);
  const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const filterId = `table-switch-goo-${safeId}`;

  const baseX = checked ? GOOEY_THUMB.travel : 0;
  const leadX = pressed
    ? checked
      ? baseX - GOOEY_THUMB.pressLean
      : baseX + GOOEY_THUMB.pressLean
    : baseX;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className={cn(
        "relative inline-flex h-[26px] w-[48px] shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200",
        checked ? "bg-emerald-500" : "bg-[#8a8a8a]",
      )}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 overflow-hidden"
      >
        <defs>
          <filter
            id={filterId}
            x="-25%"
            y="-40%"
            width="150%"
            height="180%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation={GOOEY_THUMB.blur}
              result="blur"
            />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values={GOOEY_THUMB.matrix}
              result="goo"
            />
          </filter>
        </defs>
      </svg>

      <span
        aria-hidden="true"
        style={{ inset: -GOOEY_THUMB.filterPad }}
        className="pointer-events-none absolute z-10 [filter:drop-shadow(0_2px_4px_rgba(15,23,42,0.16))]"
      >
        <span
          className="relative block h-full w-full"
          style={{
            padding: GOOEY_THUMB.filterPad,
            filter: reducedMotion ? undefined : `url(#${filterId})`,
          }}
        >
          <span className="relative block h-full w-full">
            {!reducedMotion && (
              <motion.span
                initial={false}
                animate={{ x: baseX }}
                transition={TRAIL_SPRING}
                style={{ top: 5.5, left: 5.5, willChange: "transform" }}
                className="absolute block size-[15px] rounded-full bg-white"
              />
            )}
            <motion.span
              initial={false}
              animate={{ x: leadX }}
              transition={
                reducedMotion
                  ? { duration: 0.12, ease: "easeOut" }
                  : LEAD_SPRING
              }
              style={{ top: 3.5, left: 3.5, willChange: "transform" }}
              className="absolute block size-[19px] rounded-full bg-white"
            />
          </span>
        </span>
      </span>
    </button>
  );
}

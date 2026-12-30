// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
import Image from "@/shims/image";
import {
  forwardRef,
  useId,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
  type ComponentType,
  type SVGProps,
} from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/cn";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const HOVER_PILL_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 36,
  mass: 0.72,
};

/* -------------------------------------------------------------------------- */
/* Inline Dual-Tone SVG Icons                                                 */
/* -------------------------------------------------------------------------- */




function ArrowUpRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path
        d="M4.25 9.75L9.75 4.25M9.75 4.25H5.5M9.75 4.25V8.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Types & Defaults                                                           */
/* -------------------------------------------------------------------------- */

export type ResourceLinkItem = Readonly<{
  name: string;
  description: string;
  shortDescription?: string;
  href: string;
  domain?: string;
  color?: string;
  Icon?: ComponentType<SVGProps<SVGSVGElement> & { size?: number | string }>;
  imageSrc?: string;
  letter?: string;
}>;

export type ResourceLinksPanelProps = Readonly<
  {
    title?: string;
    items: readonly ResourceLinkItem[];
    sortItems?: boolean;
  } & ComponentPropsWithoutRef<"div">
>;

function getDomain(href: string) {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href;
  }
}

/* -------------------------------------------------------------------------- */
/* Subcomponents                                                              */
/* -------------------------------------------------------------------------- */

function ListIcon({
  item,
  isActive,
}: {
  item: ResourceLinkItem;
  isActive: boolean;
}) {
  const { Icon, imageSrc, letter, color } = item;

  return (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[12px] transition-colors duration-200",
        isActive
          ? "bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
          : "bg-[#F4F3EF]",
      )}
    >
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt=""
          width={18}
          height={18}
          className="h-[18px] w-[18px] rounded object-contain"
        />
      ) : Icon ? (
        <Icon size={20} style={{ color }} />
      ) : (
        <span
          className={"font-sans text-[13px] font-semibold text-neutral-600"}
          style={{ color }}
        >
          {letter}
        </span>
      )}
    </span>
  );
}

function ListRow({
  item,
  index,
  isActive,
  isDimmed,
  pillLayoutId,
  reducedMotion,
  onActivate,
}: {
  item: ResourceLinkItem;
  index: number;
  isActive: boolean;
  isDimmed: boolean;
  pillLayoutId: string;
  reducedMotion: boolean;
  onActivate: () => void;
}) {
  const domain = item.domain ?? getDomain(item.href);
  const mobileDescription = item.shortDescription ?? item.description;

  return (
    <motion.li
      initial={
        reducedMotion ? false : { opacity: 0, y: 6, filter: "blur(3px)" }
      }
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        duration: reducedMotion ? 0 : 0.34,
        delay: reducedMotion ? 0 : index * 0.045,
        ease: EASE_OUT,
      }}
      className="relative min-w-0"
    >
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={onActivate}
        onFocus={onActivate}
        className={cn(
          "relative flex min-w-0 items-center gap-3 rounded-[12px] px-2.5 py-2 transition-opacity duration-200 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/15 max-[499px]:gap-2.5",
          isDimmed && "opacity-90",
        )}
      >
        {/* Gliding shared hover highlight — zero borders, zero layout shift */}
        {isActive ? (
          <motion.span
            layoutId={pillLayoutId}
            aria-hidden="true"
            transition={reducedMotion ? { duration: 0.08 } : HOVER_PILL_SPRING}
            className="pointer-events-none absolute inset-0 rounded-[12px] bg-[#F4F3EF]"
          />
        ) : null}

        <span className="relative z-10 flex shrink-0 items-center">
          <ListIcon item={item} isActive={isActive} />
        </span>

        <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3 max-[499px]:gap-2">
          {/* Desktop copy */}
          <p className="hidden min-w-0 flex-1 truncate font-sans text-[17px] leading-snug tracking-[-0.01em] min-[500px]:block">
            <span className="font-medium text-neutral-900">{item.name}</span>
            <span className="px-1.5 text-neutral-300">/</span>
            <span className="text-neutral-500">{item.description}</span>
          </p>

          {/* Compact mobile copy */}
          <div className="flex min-w-0 flex-1 items-baseline overflow-hidden min-[500px]:hidden">
            <span className="shrink-0 font-sans text-[15px] leading-snug font-medium text-neutral-900">
              {item.name}
            </span>
            <span className="shrink-0 px-1 font-sans text-[12px] text-neutral-300">
              /
            </span>
            <span className="min-w-0 truncate font-sans text-[13px] leading-snug text-neutral-500">
              {mobileDescription}
            </span>
          </div>

          {/* Domain + reserved arrow slot (zero horizontal shift on hover) */}
          <span className="flex shrink-0 items-center gap-1.5">
            <span
              className={cn(
                "font-mono text-[14px] tracking-[-0.01em] transition-colors duration-200 max-[499px]:text-[12px]",
                isActive ? "text-neutral-700" : "text-neutral-400",
              )}
            >
              {domain}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "flex size-3.5 shrink-0 items-center justify-center transition-opacity duration-200",
                isActive
                  ? "text-neutral-700 opacity-100"
                  : "text-neutral-300 opacity-0",
              )}
            >
              <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </span>
          </span>
        </div>
      </a>
    </motion.li>
  );
}

/* -------------------------------------------------------------------------- */
/* ResourceLinksPanel Component                                               */
/* -------------------------------------------------------------------------- */

export const ResourceLinksPanel = forwardRef<
  HTMLDivElement,
  ResourceLinksPanelProps
>(function ResourceLinksPanel(
  {
    title = "Resources",
    items,
    sortItems = true,
    className,
    ...props
  },
  ref,
) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const pillLayoutId = `resource-row-pill-${safeId}`;
  const reducedMotion = Boolean(useReducedMotion());

  const rows = useMemo(
    () =>
      sortItems
        ? [...items].sort((a, b) => a.name.localeCompare(b.name))
        : items,
    [items, sortItems],
  );

  return (
    <div
      ref={ref}
      data-slot="resource-links-panel"
      className={cn(
        "min-w-0 font-sans select-none max-[499px]:overflow-hidden",
        className,
      )}
      {...props}
    >
      <section>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-medium tracking-[-0.015em] text-neutral-900">
            {title}
          </h2>
          <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
            {rows.length}
          </span>
        </div>

        <LayoutGroup id={`resource-links-${safeId}`}>
          <ul
            onMouseLeave={() => setActiveKey(null)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setActiveKey(null);
              }
            }}
            className="-mx-2.5 mt-3 flex flex-col gap-0.5"
          >
            {rows.map((item, index) => {
              const rowKey = `${item.name}-${item.href}`;
              const isActive = activeKey === rowKey;
              const isDimmed = activeKey !== null && !isActive;

              return (
                <ListRow
                  key={rowKey}
                  item={item}
                  index={index}
                  isActive={isActive}
                  isDimmed={isDimmed}
                  pillLayoutId={pillLayoutId}
                  reducedMotion={reducedMotion}
                  onActivate={() => setActiveKey(rowKey)}
                />
              );
            })}
          </ul>
        </LayoutGroup>
      </section>
    </div>
  );
});

ResourceLinksPanel.displayName = "ResourceLinksPanel";

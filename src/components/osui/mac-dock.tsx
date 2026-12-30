// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
import {
  forwardRef,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

import { cn } from "@/lib/cn";

export type MacDockItem = Readonly<{
  title: string;
  icon: ReactNode;
  href: string;
  /** Short label shown under the icon. */
  label: string;
  active?: boolean;
}>;

export type MacDockProps = Readonly<
  {
    items: readonly MacDockItem[];
    desktopClassName?: string;
  } & Omit<ComponentPropsWithoutRef<"div">, "children">
>;

const SPRING_CONFIG = {
  mass: 0.1,
  stiffness: 170,
  damping: 13,
};

function DockLink({
  href,
  className,
  children,
  ariaLabel,
  active,
  onFocus,
  onBlur,
}: Readonly<{
  href: string;
  className?: string;
  children: ReactNode;
  ariaLabel: string;
  active?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
}>) {
  return (
    <a
      href={href}
      aria-label={ariaLabel}
      aria-current={active ? "page" : undefined}
      onFocus={onFocus}
      onBlur={onBlur}
      className={className}
    >
      {children}
    </a>
  );
}

function DockIcon({
  mouseX,
  item,
  reducedMotion,
}: Readonly<{
  mouseX: MotionValue<number>;
  item: MacDockItem;
  reducedMotion: boolean;
}>) {
  const ref = useRef<HTMLSpanElement>(null);

  const distance = useTransform(mouseX, (val) => {
    if (reducedMotion || !Number.isFinite(val)) return 145;
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return 145;
    return val - bounds.left - bounds.width / 2;
  });

  const sizeTransform = useTransform(distance, [-145, 0, 145], [36, 54, 36]);
  const liftTransform = useTransform(distance, [-145, 0, 145], [0, -4, 0]);

  const size = useSpring(sizeTransform, SPRING_CONFIG);
  const y = useSpring(liftTransform, SPRING_CONFIG);

  const [hovered, setHovered] = useState(false);

  return (
    <DockLink
      href={item.href}
      ariaLabel={item.title}
      active={item.active}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="group inline-flex w-[42px] shrink-0 min-[360px]:w-11 cursor-pointer flex-col items-center justify-end gap-1 rounded-xl"
    >
      <motion.span
        ref={ref}
        style={
          reducedMotion
            ? { width: 36, height: 36 }
            : { width: size, height: size, y, marginInline: -9 }
        }
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative flex aspect-square shrink-0 items-center justify-center transition-transform duration-150 group-active:translate-y-0.5"
      >
        <AnimatePresence>
          {hovered && (
            <motion.span
              initial={
                reducedMotion
                  ? { opacity: 1, y: 0, x: "-50%" }
                  : { opacity: 0, y: 6, x: "-50%" }
              }
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 3, x: "-50%" }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute -top-9 left-1/2 z-30 block w-fit rounded-[7px] bg-neutral-950 px-2.5 py-1 text-[11px] leading-none font-medium tracking-[-0.01em] whitespace-nowrap text-white shadow-[0_6px_16px_-4px_rgba(0,0,0,0.35)]"
            >
              {item.title}
            </motion.span>
          )}
        </AnimatePresence>

        <span className="block size-full filter-[drop-shadow(0_3px_5px_rgba(0,0,0,0.12))] transition-[filter] duration-200 group-hover:filter-[drop-shadow(0_8px_12px_rgba(0,0,0,0.18))]">
          {item.icon}
        </span>
      </motion.span>
      <span
        aria-hidden="true"
        className={cn(
          "text-[10px] leading-none font-medium tracking-[-0.01em]",
          item.active ? "text-white" : "text-neutral-300",
        )}
      >
        {item.label}
      </span>
      <span
        aria-hidden="true"
        className={cn("size-1 rounded-full", item.active ? "bg-white" : "bg-transparent")}
      />
    </DockLink>
  );
}

export const MacDock = forwardRef<HTMLDivElement, MacDockProps>(
  ({ className, items, desktopClassName, ...props }, ref) => {
    const mouseX = useMotionValue(Infinity);
    const reducedMotion = Boolean(useReducedMotion());

    return (
      <div
        ref={ref}
        data-slot="mac-dock"
        className={cn("relative overflow-visible font-sans", className)}
        {...props}
      >
        <motion.nav
          aria-label="Application dock"
          onMouseMove={(e) => mouseX.set(e.clientX)}
          onPointerMove={(e) => mouseX.set(e.clientX)}
          onMouseLeave={() => mouseX.set(Infinity)}
          onPointerLeave={() => mouseX.set(Infinity)}
          className={cn(
            "relative mx-auto flex h-[72px] w-fit items-end gap-0 rounded-[22px] min-[360px]:gap-0.5 bg-gradient-to-b from-[#3b3b3b] to-[#242424] px-1 pb-1.5 min-[400px]:gap-2 min-[400px]:px-3",
            "shadow-[0_0_0_1px_rgba(0,0,0,0.2),0_20px_34px_-12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]",
            desktopClassName,
          )}
        >
          {items.map((item) => (
            <DockIcon
              key={item.title}
              mouseX={mouseX}
              item={item}
              reducedMotion={reducedMotion}
            />
          ))}
        </motion.nav>
      </div>
    );
  },
);

MacDock.displayName = "MacDock";

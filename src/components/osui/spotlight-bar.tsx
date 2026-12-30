// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
// The spotlight bar, always open as in the mockup, with a results list that jumps to any part of the resume.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type SVGProps } from "react";

import { cn } from "@/lib/cn";

function CommandDuotoneIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* Duotone corner loop fills */}
      <path
        d="M9 9H6.5A2.5 2.5 0 1 1 9 6.5V9ZM15 9V6.5A2.5 2.5 0 1 1 17.5 9H15ZM15 15H17.5A2.5 2.5 0 1 1 15 17.5V15ZM9 15V17.5A2.5 2.5 0 1 1 6.5 15H9Z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      {/* Subtle secondary center fill */}
      <rect
        x="9"
        y="9"
        width="6"
        height="6"
        fill="currentColor"
        fillOpacity="0.06"
      />
      {/* Crisp continuous outline */}
      <path
        d="M9 9V6.5A2.5 2.5 0 1 0 6.5 9H17.5A2.5 2.5 0 1 0 15 6.5V17.5A2.5 2.5 0 1 0 17.5 15H6.5A2.5 2.5 0 1 0 9 17.5V9Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function SearchDuotoneIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle
        cx="9"
        cy="9"
        r="5.5"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.55"
      />
      <path
        d="M13.25 13.25L16.75 16.75"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export type Command = Readonly<{ id: string; label: string; hint: string; keywords?: string; run: () => void }>;

const SHADOW = "bg-white shadow-[0_14px_30px_rgba(15,23,42,0.09),0_3px_8px_rgba(15,23,42,0.055),0_1px_2px_rgba(15,23,42,0.04)]";

export function SpotlightBar({ commands, className }: Readonly<{ commands: readonly Command[]; className?: string }>) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return commands
      .filter(({ label, hint, keywords }) => {
        const text = `${label} ${hint} ${keywords ?? ""}`.toLowerCase();
        return words.every((word) => text.includes(word));
      })
      .slice(0, 7);
  }, [commands, query]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    addEventListener("keydown", onKey);
    addEventListener("pointerdown", onPointer);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("pointerdown", onPointer);
    };
  }, []);

  const run = (command: Command | undefined) => {
    if (!command) return;
    setOpen(false);
    setQuery("");
    command.run();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (results.length) setActive((active + (event.key === "ArrowDown" ? 1 : results.length - 1)) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (open) run(results[active]);
    } else if (event.key === "Escape") {
      setQuery("");
      setOpen(false);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={root} role="search" className={cn("relative z-30 flex items-center gap-3.5 font-sans", className)}>
      <button
        type="button"
        aria-label="Search this resume"
        onClick={() => input.current?.focus()}
        className={cn("flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-800 transition-transform active:scale-[0.97]", SHADOW)}
      >
        <CommandDuotoneIcon className="size-5" />
      </button>
      <div className={cn("flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full px-4 focus-within:ring-2 focus-within:ring-[#1d4ed8]", SHADOW)}>
        <SearchDuotoneIcon className="size-4 shrink-0 text-neutral-500" />
        <input
          ref={input}
          name="command"
          type="text"
          role="combobox"
          aria-label="Search commands"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `${id}-${results[active].id}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search commands…"
          value={query}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          className="min-w-0 flex-1 bg-transparent text-base text-neutral-900 outline-none placeholder:text-neutral-500 @2xl:text-[15px]"
        />
        <span aria-hidden="true" className="shrink-0 text-xs text-neutral-500">Esc</span>
      </div>
      <div hidden={!open} className={cn("absolute top-full right-0 left-0 mt-3 rounded-[20px] p-1.5", SHADOW)}>
        <ul id={`${id}-list`} role="listbox" aria-label="Results">
          {results.map((command, index) => (
            <li
              key={command.id}
              id={`${id}-${command.id}`}
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => setActive(index)}
              onClick={() => run(command)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-[14px] px-3 text-[13.5px]",
                index === active ? "bg-neutral-100 text-neutral-950" : "text-neutral-700",
              )}
            >
              <span className="truncate font-medium">{command.label}</span>
              <span className="shrink-0 text-xs text-neutral-500">{command.hint}</span>
            </li>
          ))}
        </ul>
        {results.length === 0 ? (
          <p role="status" className="px-3 py-3 text-[13.5px] text-neutral-600">
            Nothing matches. Try a company, a skill or “certificates”.
          </p>
        ) : null}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";

import type { Site } from "@/lib/content";

type Status = "loading" | "ready" | "blocked";

/**
 * Shows a live website inside the browser window.
 * A site can refuse to be framed without telling this page, so the link to open it is always visible.
 */
export function SiteFrame({ site }: Readonly<{ site: Site }>) {
  const url = `https://${site.domain}`;
  const [status, setStatus] = useState<Status>(() => (navigator.onLine && !site.refusesFrames ? "loading" : "blocked"));

  useEffect(() => {
    // Fires when the page that hosts this resume does not allow frames from other websites.
    const onViolation = (event: SecurityPolicyViolationEvent) => {
      if (/^(frame|child|default)-src/.test(event.effectiveDirective)) setStatus("blocked");
    };
    document.addEventListener("securitypolicyviolation", onViolation);
    // Some sites keep a connection open and never finish loading, so show what has arrived.
    const timer = setTimeout(() => setStatus((now) => (now === "loading" ? "ready" : now)), 4_000);
    return () => {
      document.removeEventListener("securitypolicyviolation", onViolation);
      clearTimeout(timer);
    };
  }, []);

  const link = (className: string, text: string) => (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
      {text}
      <span className="sr-only"> {site.name} (new tab)</span>
    </a>
  );

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-stone-100 px-4 py-1.5">
        <h1 className="text-[15px] font-semibold text-neutral-950">
          {site.name} <span className="font-normal text-neutral-600">{site.description}</span>
        </h1>
        {link("inline-flex min-h-11 items-center text-[13px] font-medium text-[#1d4ed8] underline underline-offset-4", "Open website")}
      </div>

      <div className="relative h-[clamp(26rem,68svh,42rem)]">
        {status === "blocked" ? (
          <div role="status" className="flex h-full flex-col items-center justify-center gap-1 px-6 pb-16 text-center">
            <span aria-hidden="true" className="mb-3 flex size-20 items-center justify-center rounded-[22px] text-4xl font-semibold text-white" style={{ background: site.color }}>
              {site.name[0].toUpperCase()}
            </span>
            <p className="text-2xl font-semibold tracking-tight text-neutral-950">{site.domain}</p>
            <p className="max-w-sm text-[15px] text-neutral-600">This page can’t show the website here. It opens in a new tab instead.</p>
            {link("mt-4 inline-flex min-h-11 items-center rounded-full bg-neutral-900 px-6 text-sm font-medium text-white transition hover:bg-neutral-700 active:scale-[0.97]", "Open website")}
          </div>
        ) : (
          <>
            {status !== "loading" ? null : (
              <div role="status" className="absolute inset-0 flex flex-col gap-4 p-6 text-[13px] text-neutral-600">
                <p>{`Loading ${site.domain}…`}</p>
                <div aria-hidden="true" className="h-8 w-2/5 rounded-lg bg-stone-100 motion-safe:animate-pulse" />
                <div aria-hidden="true" className="h-40 rounded-xl bg-stone-100 motion-safe:animate-pulse" />
                <div aria-hidden="true" className="h-4 w-4/5 rounded bg-stone-100 motion-safe:animate-pulse" />
              </div>
            )}
            <iframe
              src={url}
              title={`${site.name}, live website`}
              onLoad={() => setStatus((now) => (now === "blocked" ? now : "ready"))}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="strict-origin-when-cross-origin"
              className={`absolute inset-0 h-full w-full border-0 bg-white transition-opacity ${status === "loading" ? "opacity-0" : "opacity-100"}`}
            />
          </>
        )}
      </div>
    </div>
  );
}

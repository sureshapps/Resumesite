// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
// The email notification banner, stacked: each email is one job.
export type StackedEmail = Readonly<{ id: string; subject: string; preview: string; time: string }>;

export function EmailStack({
  avatar,
  from,
  appName,
  time,
  emails,
  onOpen,
}: Readonly<{ avatar: string; from: string; appName: string; time: string; emails: readonly StackedEmail[]; onOpen: (id: string) => void }>) {
  return (
    <section
      aria-label="Recent jobs"
      className="flex h-full flex-col overflow-hidden rounded-[20px] bg-[#FFFDF9] font-sans shadow-[0_22px_48px_-14px_rgba(15,23,42,0.12),0_5px_14px_-3px_rgba(15,23,42,0.05),0_0_0_1px_rgba(120,100,60,0.05)]"
    >
      <div className="flex items-center gap-2 bg-[#F5F2EB]/85 px-3.5 py-2.5 text-[12px]">
        <img src={avatar} alt="" className="size-5 shrink-0 rounded-full object-cover" />
        <h2 className="truncate font-medium text-neutral-800">{from}</h2>
        <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className="ml-1 size-3.5 shrink-0 text-blue-600">
          <rect x="2.25" y="4" width="13.5" height="10" rx="2.2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.35" />
          <path d="m3.1 5.65 5.15 3.45c.45.3 1.05.3 1.5 0l5.15-3.45" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
        </svg>
        <span className="text-neutral-600">{appName}</span>
        <span className="ml-auto shrink-0 font-mono text-[11px] text-neutral-600">{time}</span>
      </div>
      <ul className="flex flex-1 flex-col divide-y divide-[#efeadf]">
        {emails.map((email) => (
          <li key={email.id} className="flex flex-1">
            <button
              type="button"
              onClick={() => onOpen(email.id)}
              className="w-full cursor-pointer px-3.5 py-2.5 text-left transition-colors hover:bg-[#faf6ec]"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[13.5px] font-medium tracking-[-0.015em] text-neutral-900">{email.subject}</span>
                <span className="shrink-0 font-mono text-[11px] text-neutral-500">{email.time}</span>
              </span>
              <span className="mt-0.5 line-clamp-2 text-[12.5px] leading-[1.45] text-neutral-500">{email.preview}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

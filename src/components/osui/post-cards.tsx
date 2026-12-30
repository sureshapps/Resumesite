// From OpenSourceUI (https://opensourceui.in), adapted for this resume. See LICENSE in this folder.
// The Threads and Facebook post cards, without like and comment counts.
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const SHADOW = "shadow-[0_18px_42px_-16px_rgba(15,23,42,0.11),0_4px_12px_-3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)]";

type PostProps = Readonly<{
  avatar: string;
  author: string;
  time: string;
  image: string;
  imageAlt: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}>;

export function ThreadsPostCard({ avatar, author, time, image, imageAlt, children, footer, className }: PostProps) {
  return (
    <article className={cn("rounded-[26px] bg-white p-5 font-sans", SHADOW, className)}>
      <div className="flex h-full gap-3">
        <div className="flex flex-col items-center">
          <img src={avatar} alt="" className="size-11 shrink-0 rounded-full object-cover" />
          <div className="mt-2 w-[1.5px] flex-1 rounded-full bg-neutral-200/80" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold tracking-[-0.015em] text-neutral-900">{author}</h2>
            <span className="shrink-0 text-[13px] text-neutral-500">{time}</span>
          </div>
          <div className="mt-1 text-[15px] leading-normal text-neutral-700">{children}</div>
          <img src={image} alt={imageAlt} className="mt-3 aspect-16/10 min-h-0 w-full flex-1 rounded-[14px] object-cover" />
          {footer ? <div className="mt-3 text-[13px] text-neutral-500">{footer}</div> : null}
        </div>
      </div>
    </article>
  );
}

export function FacebookPostCard({ avatar, author, time, image, imageAlt, children, footer, className }: PostProps) {
  return (
    <article className={cn("flex flex-col rounded-[20px] bg-white p-4 font-sans", SHADOW, className)}>
      <div className="mb-3 flex items-center gap-3">
        <img src={avatar} alt="" className="size-10 shrink-0 rounded-full object-cover" />
        <div className="min-w-0">
          <h2 className="text-[13.5px] leading-snug font-semibold tracking-[-0.015em] text-neutral-900">{author}</h2>
          <p className="text-[12px] text-neutral-500">{time}</p>
        </div>
      </div>
      <div className="mb-3 text-[13px] leading-[1.5] text-neutral-700">{children}</div>
      <img src={image} alt={imageAlt} className="min-h-24 w-full flex-1 basis-0 rounded-[14px] object-cover" />
      {footer ? <div className="mt-3 border-t border-neutral-100 pt-2.5 text-[12px] text-neutral-500">{footer}</div> : null}
    </article>
  );
}

import { motion, useReducedMotion } from "motion/react";
import { useMemo, useState, type ReactNode } from "react";

import avatar from "@/assets/avatar.webp";
import background6 from "@/assets/background6.webp";
import background7 from "@/assets/background7.webp";
import banner from "@/assets/banner.webp";
import cover from "@/assets/cover.webp";
import feature from "@/assets/feature.webp";
import panelBlue from "@/assets/panel-blue.webp";
import panelMagenta from "@/assets/panel-magenta.webp";
import panelViolet from "@/assets/panel-violet.webp";
import { AnalogClockWidget } from "@/components/osui/analog-clock-widget";
import { AnnotatedText } from "@/components/osui/annotated-text";
import { AppleNotificationBanner } from "@/components/osui/apple-notification-banner";
import { BrowserMockupCard } from "@/components/osui/browser-mockup-card";
import { CareerGraphCard } from "@/components/osui/career-graph-card";
import { CertificatesTable } from "@/components/osui/certificates-table";
import { ContactForm, type ContactFormValues } from "@/components/osui/contact-form";
import { CopyButton, writeTextToClipboard } from "@/components/osui/copy-button";
import { DeployNotificationBanner } from "@/components/osui/deploy-notification-banner";
import { SiteFrame } from "@/components/site-frame";
import { EmailStack } from "@/components/osui/email-stack";
import { ExpandingImageAccordion } from "@/components/osui/expanding-image-accordion";
import { IosCalenderWidget } from "@/components/osui/ios-calender-widget";
import { IosMapLocationWidget } from "@/components/osui/ios-map-location-widget";
import { FacebookPostCard, ThreadsPostCard } from "@/components/osui/post-cards";
import { ResourceLinksPanel } from "@/components/osui/resource-links-panel";
import { RoleStatCard } from "@/components/osui/role-stat-card";
import { SlideToConfirmButton } from "@/components/osui/slide-to-confirm-button";
import { SpotlightBar, type Command } from "@/components/osui/spotlight-bar";
import { SystemAlertBanner } from "@/components/osui/system-alert-banner";
import { TwitterProfileCard } from "@/components/osui/twitter-profile-card";
import { UserMenuDropdown } from "@/components/osui/user-menu-dropdown";
import { WorkHistoryTable } from "@/components/osui/work-history-table";
import { cn } from "@/lib/cn";
import {
  education,
  formatMonth,
  formatMonths,
  highlights,
  initials,
  links,
  monthsIn,
  period,
  person,
  press,
  qualifications,
  roles,
  sites,
  skills,
  totalMonths,
  trackMonths,
  type Role,
} from "@/lib/content";
import { go } from "@/lib/route";

const current = roles.find((role) => !role.end) ?? roles[0];
const firstName = person.name.split(" ")[0];
const PANELS = [panelMagenta, panelViolet, panelBlue];
const DEGREE_IMAGES = [background6, background7];
const monogram = (letters: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${color}"/><text x="32" y="41" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="25" fill="#fff">${letters}</text></svg>`,
  )}`;
const openRole = (role: Role) => go(role.id);

const BLACK_BUTTON =
  "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-neutral-900 px-5 text-[13px] font-medium text-white transition hover:bg-neutral-700 active:scale-[0.97]";

/** One block of a screen. Blocks rise into place 40ms apart when the screen opens. */
function Block({ step, className, children, id }: Readonly<{ step: number; className?: string; children: ReactNode; id?: string }>) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      id={id}
      className={cn("min-w-0", className)}
      initial={reduced ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: step * 0.04 }}
    >
      {children}
    </motion.div>
  );
}

const BODY = "flex flex-1 flex-col justify-between gap-7 px-[max(1rem,4.5cqw)] pt-[max(2.5rem,7.5cqw)] pb-10";

/* ---------------------------------- Cover --------------------------------- */

export function CoverScreen() {
  return (
    <div className="relative flex flex-1 flex-col justify-end">
      <h1 className="sr-only">
        {person.name}, {person.headline}
      </h1>
      <img
        src={cover}
        alt="Suresh in a dark suit, lowering blue sunglasses in front of his name in pink and blue paint"
        width={1200}
        height={1506}
        className="absolute inset-x-0 top-0 h-auto w-full"
      />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-white from-35% to-transparent" />
      <div className="relative mb-[5cqw] text-center">
        <SlideToConfirmButton
          label="Slide to open resume"
          confirmedLabel="Welcome"
          onConfirm={() => setTimeout(() => go("home"), 380)}
          className="max-w-[78cqw]"
        />
      </div>
    </div>
  );
}

/* ---------------------------------- Home ---------------------------------- */

export function HomeScreen() {
  const commands = useMemo<Command[]>(
    () => [
      { id: "portfolio", label: "Portfolio", hint: "Live websites", keywords: "projects sites apps", run: () => go("portfolio") },
      { id: "work", label: "Work history", hint: "Table", keywords: "jobs experience career", run: () => go("work") },
      { id: "skills", label: "Skills", hint: "List", keywords: skills.flatMap((group) => group.items).join(" "), run: () => go("skills") },
      { id: "certificates", label: "Certificates", hint: "Table", keywords: "courses education", run: () => go("certificates") },
      { id: "contact", label: `Contact ${firstName}`, hint: "Form", keywords: "email phone message hire", run: () => go("contact") },
      ...sites.map((site) => ({ id: site.id, label: site.name, hint: "Website", keywords: `${site.domain} ${site.description}`, run: () => go(site.id) })),
      ...roles.map((role) => ({
        id: role.id,
        label: role.title,
        hint: role.shortName,
        keywords: `${role.company} ${role.duties.join(" ")}`,
        run: () => openRole(role),
      })),
      ...qualifications.map((item) => ({ id: item.id, label: item.name, hint: "Certificate", keywords: item.issuer, run: () => go("certificates") })),
    ],
    [],
  );

  return (
    <div className={BODY}>
      <h1 className="sr-only">
        {person.name}, {person.headline}
      </h1>
      <Block step={0} className="relative z-30 grid grid-cols-1 items-center gap-4 @2xl:grid-cols-2 @2xl:gap-8">
        <UserMenuDropdown
          align="left"
          className="justify-self-start @2xl:justify-self-center"
          userName={person.name}
          userEmail={person.email}
          avatarSrc={avatar}
          avatarAlt=""
          items={[
            { id: "portfolio", label: "Portfolio", onClick: () => go("portfolio") },
            { id: "work", label: "Work history", onClick: () => go("work") },
            { id: "skills", label: "Skills", onClick: () => go("skills") },
            { id: "certificates", label: "Certificates", onClick: () => go("certificates") },
            { id: "contact", label: "Contact", onClick: () => go("contact") },
            { id: "line", separator: true },
            { id: "cover", label: "Back to the cover", onClick: () => go("cover") },
          ]}
        />
        <SpotlightBar commands={commands} />
      </Block>

      <div className="grid gap-7 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] @2xl:gap-10">
        <Block step={1}>
          <TwitterProfileCard
            className="h-full w-full [&_[data-slot=twitter-profile-card-cover]]:h-32"
            name={person.name}
            username={person.handle}
            bio={person.bio}
            location={person.location.split(",")[0]}
            website={person.site}
            following={roles.length}
            followingLabel="roles"
            followers={String(qualifications.length)}
            followersLabel="certificates"
            coverImage={banner}
            coverImageAlt=""
            avatar={avatar}
            avatarAlt="Suresh wearing blue sunglasses"
            followButton={
              <button type="button" onClick={() => go("contact")} className={BLACK_BUTTON}>
                Contact
              </button>
            }
          />
        </Block>
        <div className="flex flex-col justify-between gap-6">
          <Block step={2} className="grid grid-cols-3 gap-3 @2xl:gap-4">
            <AnalogClockWidget />
            <IosMapLocationWidget city={person.location.split(",")[0]} />
            <IosCalenderWidget />
          </Block>
          <Block step={3}>
            <RoleStatCard
              title={current.title}
              subtitle={`${current.shortName}, ${current.end ? "latest" : "current"} job`}
              stats={[
                { label: "Since", value: formatMonth(current.start) },
                current.statLabel && current.statValue
                  ? { label: current.statLabel, value: current.statValue }
                  : { label: "Duties", value: String(current.duties.length) },
                { label: "Length", value: formatMonths(monthsIn(current)) },
              ]}
            />
          </Block>
          <Block step={4} className="pb-2 text-center text-[22px] tracking-tight text-neutral-900">
            <AnnotatedText variant="doubleUnderline" color="text-emerald-500">
              {person.experience || `${Math.floor(totalMonths / 12)} years of experience`}
            </AnnotatedText>
          </Block>
        </div>
      </div>

      <Block step={5} className="flex justify-center @2xl:justify-end @2xl:pr-4">
        {person.email ? <CopyButton command={person.email} pointerNote="one copy, straight to me" /> : null}
      </Block>

      <div className={cn("grid gap-7", skills.length > 0 && "@2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]")}>
        <div className="flex flex-col gap-6">
          {highlights.length > 0 ? <Block step={6}>
            <ExpandingImageAccordion
              className="max-w-none"
              trigger="click"
              items={highlights.map(({ id, title, meta }, index) => ({ id, src: PANELS[index % PANELS.length], alt: `Open ${title}`, title, meta }))}
              onActiveClick={(item) => go(highlights.find(({ id }) => id === item.id)!.opens)}
            />
          </Block> : null}
          <Block step={7} className="grid gap-4 @lg:grid-cols-2">
            {(["Engineering", "Design"] as const).map((track) => (
              <SystemAlertBanner
                key={track}
                title={track}
                appName={`${roles.filter((role) => role.track === track).length} roles`}
                time=""
                description={
                  track === "Engineering"
                    ? `${formatMonths(trackMonths(track))} in software, web and IT operations.`
                    : `${formatMonths(trackMonths(track))} in branding, campaigns and creative direction.`
                }
                value={trackMonths(track) / totalMonths}
                showTriggerLabel={`Show ${track.toLowerCase()} time`}
              />
            ))}
          </Block>
        </div>
        {skills.length > 0 ? <Block step={8}>
          <EmailStack
            avatar={avatar}
            from={firstName}
            appName="Skills"
            time={`${skills.reduce((sum, group) => sum + group.items.length, 0)} tools`}
            emails={skills.map((group) => ({ id: group.name, subject: group.name, preview: group.items.join(", "), time: String(group.items.length) }))}
            onOpen={() => go("skills")}
          />
        </Block> : null}
      </div>
    </div>
  );
}

/* ---------------------------------- Work ---------------------------------- */

export function WorkScreen() {
  return (
    <div className={BODY}>
      <h1 className="sr-only">Work history and certificates</h1>
      <Block step={0}>
        <WorkHistoryTable roles={roles} onOpen={openRole} />
      </Block>

      <div className={cn("grid gap-6", press.length > 0 && "@2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]")}>
        {press.length > 0 ? (
          <Block step={1} className="flex flex-col gap-6">
            {press.map((item) => (
              <ThreadsPostCard
                key={item.id}
                className="flex-1"
                avatar={avatar}
                author={item.title}
                time={item.date}
                image={feature}
                imageAlt={`${firstName} lowering blue sunglasses`}
                footer={item.source}
              >
                {item.text}
              </ThreadsPostCard>
            ))}
          </Block>
        ) : null}
        <div className="grid gap-6 @lg:grid-cols-2">
          <Block step={2}>
            <TwitterProfileCard
              className="h-full w-full"
              name={current.shortName}
              username={`Since ${formatMonth(current.start)}`}
              bio={current.summary || current.duties[0]}
              location={person.location.split(", ").at(-1)!}
              website={current.end ? "Latest job" : "Current job"}
              websiteIcon={<span className={cn("size-2 rounded-full", current.end ? "bg-neutral-400" : "bg-emerald-500")} />}
              following={current.duties.length}
              followingLabel="duties"
              followers={formatMonths(monthsIn(current))}
              followersLabel={current.end ? "in total" : "so far"}
              coverImage={background7}
              coverImageAlt=""
              avatar={monogram(initials(current.shortName), "#1d4ed8")}
              avatarAlt=""
              followButton={
                <button type="button" onClick={() => openRole(current)} className={cn(BLACK_BUTTON, "px-3.5")}>
                  Open
                </button>
              }
            />
          </Block>
          {education.map((item, index) => (
            <Block key={item.id} step={3}>
              <FacebookPostCard
                className="h-full"
                avatar={monogram(initials(item.name), "#7c2d92")}
                author={`Degree, ${item.shortName}`}
                time={item.date}
                image={DEGREE_IMAGES[index % DEGREE_IMAGES.length]}
                imageAlt=""
                footer={item.result}
              >
                {item.name}, {item.school}
              </FacebookPostCard>
            </Block>
          ))}
          <Block step={4} className="@lg:col-span-2">
            <CareerGraphCard onOpen={openRole} />
          </Block>
        </div>
      </div>

      {qualifications.length > 0 ? (
        <Block step={5} id="certificates-table" className="scroll-mt-6">
          <CertificatesTable rows={qualifications} />
        </Block>
      ) : null}
    </div>
  );
}

/* --------------------------------- Browser -------------------------------- */

const PAGES = [{ id: "skills", label: "Skills" }, ...roles.map((role) => ({ id: role.id, label: role.shortName }))];

function SkillsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">Skills</h1>
      {skills.length === 0 ? <p className="mt-2 text-[15px] text-neutral-600">Skills will be listed here soon. Each job page shows what the work involved.</p> : null}
      <dl className="mt-5 space-y-5">
        {skills.map((group) => (
          <div key={group.name}>
            <dt className="text-sm font-medium text-neutral-900">{group.name}</dt>
            <dd className="mt-2 flex flex-wrap gap-1.5">
              {group.items.map((item) => (
                <span key={item} className="rounded-lg bg-stone-100 px-2.5 py-1 text-[13px] text-stone-800">{item}</span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function RolePage({ role }: Readonly<{ role: Role }>) {
  return (
    <>
      <h1 className="text-2xl leading-tight font-semibold tracking-tight text-neutral-950">{role.title}</h1>
      <p className="mt-1 text-[15px] text-neutral-700">
        {role.company}
        {role.note ? ` (${role.note.toLowerCase()})` : ""}
      </p>
      <p className="mt-1 font-mono text-[13px] text-neutral-500">
        {period(role)}, {formatMonths(monthsIn(role))}
      </p>
      <ul className="mt-5 space-y-2.5 text-[15px] leading-relaxed text-neutral-700">
        {role.duties.map((duty) => (
          <li key={duty} className="relative pl-4 before:absolute before:top-[0.65em] before:left-0 before:size-1.5 before:rounded-full before:bg-[#1d4ed8]">
            {duty}
          </li>
        ))}
      </ul>
    </>
  );
}

export function BrowserScreen({ page }: Readonly<{ page: string }>) {
  const site = sites.find((item) => item.id === page) ?? (page === "portfolio" ? sites[0] : undefined);
  const role = roles.find((item) => item.id === page);
  const pages: readonly { id: string; label: string }[] = site ? sites.map(({ id, name }) => ({ id, label: name })) : PAGES;
  const index = Math.max(0, pages.findIndex((item) => item.id === (site?.id ?? page)));
  const ai = qualifications.filter((item) => item.area === "AI");
  const step = (offset: number) => (pages[index + offset] ? () => go(pages[index + offset].id) : undefined);

  return (
    <div className={cn(BODY, "@2xl:px-[3cqw]")}>
      <Block step={0}>
        <BrowserMockupCard
          className="max-w-none"
          domain={site?.domain ?? person.site}
          path={site ? "" : `/${pages[index].id}`}
          onBack={step(-1)}
          onForward={step(1)}
          viewportClassName={site ? undefined : "@2xl:flex-row"}
        >
          <nav
            aria-label={site ? "Portfolio websites" : "Pages"}
            className={cn(
              "scrollbar-none flex shrink-0 gap-1 overflow-x-auto border-b border-stone-100 p-2",
              !site && "@2xl:w-48 @2xl:flex-col @2xl:border-r @2xl:border-b-0 @2xl:p-3",
            )}
          >
            {pages.map((item, at) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={at === index ? "page" : undefined}
                className={cn(
                  "flex min-h-11 shrink-0 items-center rounded-[10px] px-3 text-[13px] whitespace-nowrap @2xl:min-h-9",
                  at === index ? "bg-stone-100 font-medium text-neutral-950" : "text-neutral-600 hover:bg-stone-50 hover:text-neutral-950",
                )}
              >
                {item.label}
              </a>
            ))}
          </nav>
          {site ? (
            <SiteFrame key={site.id} site={site} />
          ) : (
            <motion.div key={pages[index].id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }} className="min-w-0 flex-1 p-5 @2xl:p-7">
              {role ? <RolePage role={role} /> : <SkillsPage />}
            </motion.div>
          )}
        </BrowserMockupCard>
      </Block>

      <Block step={1} className="grid gap-4 @2xl:grid-cols-2 @2xl:px-[2cqw]">
        <DeployNotificationBanner
          project={current.shortName}
          appName={current.title}
          branch={current.end ? "latest" : "current"}
          duration={formatMonths(monthsIn(current))}
          showTriggerLabel="Show current job"
        />
        {ai.length > 0 ? (
          <AppleNotificationBanner
            sender={`${ai.length} AI ${ai.length === 1 ? "certificate" : "certificates"}`}
            title="Learning"
            message={ai.length > 2 ? `${ai[0].name}, ${ai[1].name} and ${ai.length - 2} more.` : `${ai.map((item) => item.name).join(" and ")}.`}
            time=""
            avatarSrc={avatar}
            avatarAlt=""
            showTriggerLabel="Show AI certificates"
          />
        ) : null}
      </Block>

      {links.length > 0 ? <Block step={2} className="@2xl:px-[2cqw]">
        <ResourceLinksPanel title="Links" items={links} sortItems={false} />
      </Block> : null}
    </div>
  );
}

/* --------------------------------- Contact -------------------------------- */

declare global {
  interface Window {
    claude?: { hot?: { data?: { draft?: ContactFormValues }; snapshot?: (read: () => unknown) => void } };
  }
}

/** Kept outside the component, so a half-written message survives a visit to another screen. */
let draft: ContactFormValues = window.claude?.hot?.data?.draft ?? { name: "", email: "", subject: "", message: "" };
window.claude?.hot?.snapshot?.(() => ({ draft }));
const keepDraft = (values: ContactFormValues) => {
  draft = values;
};

const letter = () => `${draft.message}\n\n${draft.name}\n${draft.email}`;

function CopyTextButton({ text }: Readonly<{ text: string }>) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      onClick={() => writeTextToClipboard(text).then(() => setState("copied"), () => setState("failed"))}
      className="min-h-11 cursor-pointer rounded-full bg-neutral-100 px-5 text-[13px] font-medium text-neutral-900 hover:bg-neutral-200"
    >
      <span aria-live="polite">{{ idle: "Copy text", copied: "Copied", failed: "Select the text above to copy it" }[state]}</span>
    </button>
  );
}

export function ContactScreen() {
  return (
    <div className={BODY}>
      <Block step={0} className="@2xl:px-[4cqw]">
        <h1 className="text-[22px] font-semibold tracking-tight text-neutral-950">Contact</h1>
        <p className="mt-1 text-[15px] text-neutral-600">{person.location}</p>
        <div className="mt-5 flex flex-wrap gap-4">
          {person.email ? <CopyButton command={person.email} promptSymbol="" /> : null}
          {person.phone ? <CopyButton command={person.phone} promptSymbol="" /> : null}
        </div>
      </Block>

      {person.email ? <Block step={1} className="mx-auto w-full max-w-xl py-4">
        <ContactForm
          className="max-w-none"
          subtitle={`Write your message here, then send it to ${person.email} from your own email.`}
          submitLabel="Prepare email"
          successTitle="Your email is ready"
          successMessage={`Nothing has been sent yet. Open it in your email app, or copy the text and send it to ${person.email}.`}
          initialValues={draft}
          onValuesChange={keepDraft}
          successActions={(edit) => (
            <div className="mt-5 space-y-4">
              <pre className="max-h-48 overflow-auto rounded-[14px] bg-[#F4F3EF] p-3.5 font-sans text-[13.5px] leading-relaxed whitespace-pre-wrap text-neutral-800">
                {draft.subject}
                {"\n\n"}
                {letter()}
              </pre>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${person.email}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(letter())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={BLACK_BUTTON}
                >
                  Open in email app
                </a>
                <CopyTextButton text={`${draft.subject}\n\n${letter()}`} />
                <button type="button" onClick={edit} className="min-h-11 cursor-pointer rounded-full px-4 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100">
                  Edit message
                </button>
              </div>
            </div>
          )}
        />
      </Block> : null}

      {links.length > 0 ? <Block step={2} className="@2xl:px-[4cqw]">
        <ResourceLinksPanel title="Elsewhere" items={links} sortItems={false} />
      </Block> : null}
    </div>
  );
}

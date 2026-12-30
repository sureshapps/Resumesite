import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef } from "react";

import { Device } from "@/components/device";
import { AdobePhotoshopIcon, AppleAppStoreIcon, AppleMusicIcon, AppleSafariIcon, NotionCalendarIcon, SpotifyIcon } from "@/components/osui/icons";
import { MacDock } from "@/components/osui/mac-dock";
import { BrowserScreen, ContactScreen, CoverScreen, HomeScreen, WorkScreen } from "@/components/screens";
import { sites } from "@/lib/content";
import { useRoute } from "@/lib/route";

const DOCK = [
  { page: "home", label: "Home", Icon: AdobePhotoshopIcon },
  { page: "skills", label: "Skills", Icon: SpotifyIcon },
  { page: "work", label: "Work", Icon: NotionCalendarIcon },
  { page: "certificates", label: "Certs", title: "Certs: certificates", Icon: AppleMusicIcon },
  { page: "contact", label: "Contact", Icon: AppleAppStoreIcon },
  { page: "portfolio", label: "Portfolio", Icon: AppleSafariIcon },
] as const;

export function App() {
  const { page, screen } = useRoute();
  const content = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const activePage = screen !== "browser" ? page : page === "portfolio" || sites.some((site) => site.id === page) ? "portfolio" : "skills";

  // Start each screen from the top, with the keyboard and screen reader inside it.
  useEffect(() => {
    const isFirst = first.current;
    first.current = false;
    const timer = setTimeout(() => {
      if (page === "certificates") {
        document.getElementById("certificates-table")?.scrollIntoView({ block: "start" });
      } else if (!isFirst) {
        scrollTo({ top: 0 });
      }
      if (!isFirst) content.current?.focus({ preventScroll: true });
    }, 280);
    return () => clearTimeout(timer);
  }, [screen, page === "certificates"]);

  const isCover = screen === "cover";

  return (
    <MotionConfig reducedMotion="user">
      <main className="px-1.5 pt-4 @container sm:px-6 sm:pt-8">
        <Device
          fit={isCover}
          dock={
            isCover ? undefined : (
              <MacDock
                items={DOCK.filter((item) => item.page !== "portfolio" || sites.length > 0).map(({ page: target, label, Icon, ...rest }) => ({
                  title: "title" in rest ? rest.title : label,
                  label,
                  href: `#${target}`,
                  active: target === activePage,
                  icon: <Icon className="size-full" />,
                }))}
              />
            )
          }
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={screen}
              ref={content}
              tabIndex={-1}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="@container flex flex-1 flex-col outline-none"
            >
              {screen === "cover" ? <CoverScreen /> : null}
              {screen === "home" ? <HomeScreen /> : null}
              {screen === "work" ? <WorkScreen /> : null}
              {screen === "browser" ? <BrowserScreen page={page} /> : null}
              {screen === "contact" ? <ContactScreen /> : null}
            </motion.div>
          </AnimatePresence>
        </Device>
      </main>
      <footer className="mx-auto flex max-w-[61rem] flex-wrap items-center justify-center gap-x-6 px-4 pt-6 pb-6 text-center text-[13px] text-neutral-600">
        {isCover ? (
          <a href="#home" className="inline-flex min-h-11 items-center font-medium text-neutral-900 underline underline-offset-4">
            Open without sliding
          </a>
        ) : null}
        <p>
          Interface components from{" "}
          <a href="https://opensourceui.in" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">
            OpenSourceUI
          </a>
          , opensourceui.in
        </p>
      </footer>
    </MotionConfig>
  );
}

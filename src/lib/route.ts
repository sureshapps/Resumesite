import { useSyncExternalStore } from "react";

import { roles, sites } from "@/lib/content";

export type Screen = "cover" | "home" | "work" | "browser" | "contact";

const SCREENS: Record<string, Screen> = {
  home: "home",
  work: "work",
  certificates: "work",
  skills: "browser",
  portfolio: "browser",
  contact: "contact",
};

function subscribe(notify: () => void) {
  addEventListener("hashchange", notify);
  return () => removeEventListener("hashchange", notify);
}

/** The address after # picks the screen, so every screen and job can be linked to. */
export function useRoute() {
  const page = useSyncExternalStore(subscribe, () => location.hash.slice(1));
  const screen: Screen = [...roles, ...sites].some((item) => item.id === page) ? "browser" : (SCREENS[page] ?? "cover");
  return { page, screen } as const;
}

export const go = (page: string) => {
  location.hash = page;
};

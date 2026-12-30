import type { SectionId } from "./assistant";

const HIGHLIGHT = ["ring-4", "ring-accent", "ring-offset-4", "ring-offset-bg"];

/** Scrolls the well page to a section and outlines it for two seconds. */
export const scrollToSection = (id: SectionId) => {
  const el = document.getElementById(id);
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  el.classList.add(...HIGHLIGHT);
  window.setTimeout(() => el.classList.remove(...HIGHLIGHT), 2000);
};

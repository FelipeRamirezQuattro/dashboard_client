/**
 * Scripted answers for the "Ask this well" panel. No model is called. Every
 * figure comes from fixture.ts through derive.ts, so answers match the page.
 */
import type { BusinessSystem, Run, SourceApp, Well } from "./fixture";
import type { PageAssistant } from "../../types/chatbot.types";
import { chemicalLead, formatDate, formatMoney, medianRunLife, percentRunningAt, runDays, runsOf, salesOf, toTime } from "./derive";

export type SectionId = "well-runs" | "well-run-life" | "well-chemistry" | "well-teardown" | "well-designs" | "well-sales";

export interface Source {
  app: SourceApp | BusinessSystem;
  record: string;
  section: SectionId;
}

export interface Answer {
  /** One sentence each. */
  lines: string[];
  sources: Source[];
  /** Closing line kept apart from the sentences above. */
  note?: string;
}

interface Entry {
  question: string;
  match: RegExp;
  answer: (well: Well) => Answer;
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const liftRuns = (well: Well) => [...runsOf(well, "rod pump"), ...runsOf(well, "ESP clamp")];
const appOf = (run: Run): SourceApp => (run.equipment === "ESP clamp" ? "Clamp Tracker" : "Pump Tracker");

const whyPulled = (well: Well): Answer => {
  const run = liftRuns(well)
    .filter((r) => r.pulled)
    .sort((a, b) => toTime(b.pulled!) - toTime(a.pulled!))[0];
  if (!run?.pulled) {
    return { lines: ["No pump or ESP pull is on record for this well.", "There is no pull to explain."], sources: [] };
  }

  const lines = [`The last pull was on ${formatDate(run.pulled)}: ${lowerFirst(run.description)}, after ${runDays(run)} days in the well.`];
  const sources: Source[] = [{ app: appOf(run), record: "run history", section: "well-runs" }];
  if (run.pullReason) lines.push(`The recorded reason is ${lowerFirst(run.pullReason)}.`);

  const t = well.teardown;
  if (t && run.equipment === "rod pump" && toTime(t.date) >= toTime(run.pulled)) {
    const scale = t.solids.find((s) => s.material === "Iron sulfide");
    lines.push(
      `The teardown on ${formatDate(t.date)} found the primary failed component was the ${lowerFirst(t.primaryFailure)}` +
        (scale ? `, with iron sulfide making up ${scale.percent}% of recovered solids.` : "."),
    );
    sources.push({ app: "Pump Tracker", record: "teardown", section: "well-teardown" });
  } else {
    lines.push("No teardown is on record for that pull.");
  }

  const programs = runsOf(well, "chemical treatment");
  const pulledAt = toTime(run.pulled);
  const activeAtPull = programs.some((p) => toTime(p.installed) <= pulledAt && (!p.pulled || toTime(p.pulled) >= pulledAt));
  const endedBefore = programs.find((p) => p.pulled && toTime(p.pulled) < pulledAt);
  if (!activeAtPull && endedBefore?.pulled) {
    lines.push(`The chemical treatment program had ended on ${formatDate(endedBefore.pulled)}, before this pull.`);
    if (well.chemistry.length) sources.push({ app: "Chem Tracker", record: "samples", section: "well-chemistry" });
  }

  return { lines, sources };
};

const howLong = (well: Well): Answer => {
  const current = liftRuns(well).find((r) => !r.pulled);
  if (!current) {
    return { lines: ["No pump or ESP is running in this well now.", "There is no current run to estimate."], sources: [] };
  }

  const day = runDays(current);
  const runsSource: Source = { app: appOf(current), record: "current run", section: "well-runs" };
  if (!well.runLife || current.equipment !== "rod pump") {
    return {
      lines: [`The current run is at day ${day}.`, "There is no run life comparison for this well, so this demo gives no expectation."],
      sources: [runsSource],
    };
  }

  const median = medianRunLife(well.runLife);
  return {
    lines: [
      median === undefined
        ? `Median run life in similar wells has not been reached, in a sample of ${well.runLife.sampleSize} runs.`
        : `The median run life in similar wells is ${median} days, from a sample of ${well.runLife.sampleSize} runs.`,
      `The current run was installed on ${formatDate(current.installed)} and is at day ${day}, when ${percentRunningAt(well.runLife, day)}% of similar runs were still running.`,
      "This is an expectation from similar wells, not a failure date for this pump.",
    ],
    sources: [{ app: "Pump Tracker", record: "run life comparison", section: "well-run-life" }, runsSource],
  };
};

const APPROVAL = "Recommendation only. An engineer approves the design.";

const runNext = (well: Well): Answer => {
  const lead = chemicalLead(well);
  const t = well.teardown;
  const recommendation =
    t?.recommendation ??
    (lead ? `${lead.lastProgramEnded ? "Restart" : "Start"} chemical treatment for iron sulfide scale.` : undefined);
  if (!recommendation) {
    return {
      lines: ["No recommendation is on record for this well.", "This demo only repeats what its records support."],
      sources: [],
      note: APPROVAL,
    };
  }

  const lines = [`The recommended next step is to ${lowerFirst(recommendation)}`];
  const sources: Source[] = [];
  if (t) sources.push({ app: "Pump Tracker", record: "teardown", section: "well-teardown" });
  if (lead) {
    const iron = lead.latestSample
      ? `, iron residual was ${lead.latestSample.ironPpm} ppm on ${formatDate(lead.latestSample.date)},`
      : "";
    lines.push(`The ${formatDate(lead.teardownDate)} teardown found ${lead.scalePercent}% iron sulfide${iron} and no chemical program is active.`);
    if (lead.latestSample) sources.push({ app: "Chem Tracker", record: "samples", section: "well-chemistry" });
  }
  const design = well.designs?.[well.designs.length - 1];
  if (design) {
    lines.push(`For the equipment, the latest design on record is v${design.version}, ${lowerFirst(design.title)}, dated ${formatDate(design.date)}.`);
    sources.push({ app: "Designer", record: `design v${design.version}`, section: "well-designs" });
  }
  // The answer is two sentences at minimum, even for a well with summary data only.
  if (lines.length < 2) lines.push("No other supporting record is loaded for this well.");

  return { lines, sources, note: APPROVAL };
};

const PLANNED = "The sales connection to LillyWorks is planned, and this is sample data.";

const whatSold = (well: Well): Answer => {
  const sales = [...salesOf(well)].reverse();
  if (sales.length === 0) {
    return { lines: ["No sales orders are on record for this well.", PLANNED], sources: [] };
  }

  const total = sales.reduce((sum, s) => sum + s.total, 0);
  const orders = sales.map((s) => `${s.design.order.number} on ${formatDate(s.design.order.date)} for ${formatMoney(s.total)}`);
  const list = orders.length === 1 ? orders[0] : `${orders.slice(0, -1).join("; ")}; and ${orders[orders.length - 1]}`;

  return {
    lines: [
      `This well has ${sales.length} sales ${sales.length === 1 ? "order" : "orders"}, ${formatMoney(total)} in total.`,
      `${sales.length === 1 ? "It is" : "They are"} ${list}.`,
      PLANNED,
    ],
    sources: sales.map((s) => ({ app: "LillyWorks", record: `order ${s.design.order.number}`, section: "well-sales" })),
  };
};

export const ENTRIES: Entry[] = [
  {
    question: "Why was the last pump pulled?",
    match: /\bwhy\b.*\b(pull|pulled|fail|failed|failure)\b|\b(pull|failure) reason\b/i,
    answer: whyPulled,
  },
  {
    question: "How long should the current run last?",
    match: /\bhow long\b.*\b(should|will|can|expect|expected)\b|\b(run life|expected life|life expectancy)\b/i,
    answer: howLong,
  },
  {
    question: "What should we run next?",
    match: /\bwhat\b.*\b(run|install|put)\b.*\bnext\b|\brecommend(ation|ed)?\b|\bnext (design|string)\b/i,
    answer: runNext,
  },
  {
    question: "What have we sold to this well?",
    match: /\b(sold|sales|orders)\b|\bdid we sell\b/i,
    answer: whatSold,
  },
];

/**
 * The well page's skills inside the OSI Assistant. Answers only when exactly one entry
 * matches; any other question returns null and goes to the normal assistant.
 */
export const wellAssistant = (well: Well, onSection: (id: SectionId) => void): PageAssistant => ({
  id: `well-${well.id}`,
  title: well.name,
  note: "Scripted answers from sample data.",
  readingLabel: "Reading the well's records",
  suggestions: ENTRIES.map((e) => e.question),
  context: { page: "well-manager", wellId: well.id, wellName: well.name },
  answer: (question) => {
    const matches = ENTRIES.filter((e) => e.match.test(question));
    if (matches.length !== 1) return null;
    const { lines, sources, note } = matches[0].answer(well);
    return {
      lines: note ? [...lines, `**${note}**`] : lines,
      sources: sources.map((s) => ({ label: `${s.app} ${s.record}`, onSelect: () => onSection(s.section) })),
    };
  },
});

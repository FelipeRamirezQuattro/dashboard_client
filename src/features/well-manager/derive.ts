import {
  APP_LINKS,
  AS_OF,
  products,
  wells as allWells,
  type BusinessSystem,
  type Design,
  type DesignItem,
  type TimelineEvent,
  type EquipmentClass,
  type PullReason,
  type Run,
  type RunLife,
  type SourceApp,
  type Well,
} from "./fixture";

const DAY_MS = 86_400_000;

export const toTime = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export const formatDate = (iso: string) =>
  new Date(toTime(iso)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export const runDays = (run: Run) =>
  Math.round((toTime(run.pulled ?? AS_OF) - toTime(run.installed)) / DAY_MS);

/** Runs of one equipment class, newest first. */
export const runsOf = (well: Well, equipment: EquipmentClass) =>
  well.runs
    .filter((r) => r.equipment === equipment)
    .sort((a, b) => toTime(b.installed) - toTime(a.installed));

/** First day on which half or fewer of the runs are still going. */
export const medianRunLife = ({ curve }: RunLife) =>
  curve.find((p) => p.percentRunning <= 50)?.day;

export const percentRunningAt = ({ curve }: RunLife, day: number) =>
  [...curve].reverse().find((p) => p.day <= day)?.percentRunning ?? 100;

/**
 * Cross-division rule: the last teardown found iron sulfide and the well has no
 * chemical program still running.
 */
export const chemicalLead = (well: Well) => {
  const scale = well.teardown?.solids.find((s) => s.material === "Iron sulfide" && s.percent > 0);
  const programs = runsOf(well, "chemical treatment");
  if (!well.teardown || !scale || programs.some((p) => !p.pulled)) return null;

  return {
    teardownDate: well.teardown.date,
    scalePercent: scale.percent,
    lastProgramEnded: programs[0]?.pulled,
    latestSample: [...well.chemistry].sort((a, b) => toTime(b.date) - toTime(a.date))[0],
  };
};

export const sourceCount = (well: Well) => well.sourceAppCount ?? well.aliases.length;

/** Days of the run now in the well: rod pump first, then ESP, then downhole tool. */
export const currentRunDays = (well: Well) => {
  for (const equipment of ["rod pump", "ESP clamp", "downhole tool"] as const) {
    const run = runsOf(well, equipment).find((r) => !r.pulled);
    if (run) return runDays(run);
  }
  return undefined;
};

export type MapStatus = "running" | "pulled" | "lead";

export const MAP_STATUS_LABEL: Record<MapStatus, string> = {
  running: "Running",
  pulled: "Pulled",
  lead: "Lead flagged",
};

export const mapStatus = (well: Well): MapStatus =>
  chemicalLead(well) ? "lead" : well.status === "Running" ? "running" : "pulled";

const median = (values: number[]) => {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return Math.round(sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
};

const completedRuns = (wells: Well[]) => wells.flatMap((w) => w.runs.filter((r) => r.pulled));

export const fleetKpis = (wells: Well[]) => {
  const rodRuns = completedRuns(wells).filter((r) => r.equipment === "rod pump");
  return {
    totalWells: wells.length,
    wellsRunning: wells.filter((w) => w.runs.some((r) => !r.pulled)).length,
    medianRodPumpDays: median(rodRuns.map(runDays)),
    completedRodPumpRuns: rodRuns.length,
    openLeads: wells.filter((w) => chemicalLead(w)).length,
  };
};

export const pullsByReason = (wells: Well[]) => {
  const counts = new Map<PullReason, number>();
  completedRuns(wells).forEach((r) => {
    if (r.pullReason) counts.set(r.pullReason, (counts.get(r.pullReason) ?? 0) + 1);
  });
  return [...counts].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
};

/** Median length of completed runs, per equipment class. */
export const medianDaysByClass = (wells: Well[]) =>
  (["downhole tool", "chemical treatment", "rod pump", "ESP clamp"] as EquipmentClass[]).flatMap((equipment) => {
    const value = median(completedRuns(wells).filter((r) => r.equipment === equipment).map(runDays));
    return value === undefined ? [] : [{ label: equipment[0].toUpperCase() + equipment.slice(1), value }];
  });

export const appLink = (source: SourceApp | BusinessSystem): string | undefined =>
  ({
    LillyWorks: undefined,
    Designer: APP_LINKS.designer,
    "Chem Tracker": APP_LINKS.chemTracker,
    "Pump Tracker": APP_LINKS.pumpTracker,
    "Clamp Tracker": APP_LINKS.clampTracker,
  })[source];

export const formatMoney = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  });

export const findProduct = (id: string) => products.find((p) => p.id === id);

/** Order lines are the design's OSI items at catalog price. */
export const orderLines = (design: Design) =>
  design.items.flatMap((item) => {
    const product = item.productId ? findProduct(item.productId) : undefined;
    return product
      ? [{ productId: product.id, partNumber: product.partNumber, description: product.name, quantity: item.quantity, unitPrice: product.unitPrice, total: item.quantity * product.unitPrice }]
      : [];
  });

export const orderTotal = (design: Design) => orderLines(design).reduce((sum, line) => sum + line.total, 0);

/** Newest order first. */
export const salesOf = (well: Well) =>
  [...(well.designs ?? [])]
    .sort((a, b) => toTime(b.order.date) - toTime(a.order.date))
    .map((design) => ({ design, lines: orderLines(design), total: orderTotal(design) }));

/** Days the well has had an ESP or rod pump in it, across all runs. */
export const liftRunDays = (well: Well) =>
  well.runs.filter((r) => r.equipment === "rod pump" || r.equipment === "ESP clamp").reduce((sum, r) => sum + runDays(r), 0);

export const salesFigures = (well: Well) => {
  const sales = salesOf(well);
  const lifetime = sales.reduce((sum, s) => sum + s.total, 0);
  const days = liftRunDays(well);
  return { lifetime, orders: sales.length, runDays: days, perRunDay: days ? Math.round((lifetime / days) * 100) / 100 : undefined };
};

/** The well's timeline plus one event per sales order. */
export const timelineOf = (well: Well): TimelineEvent[] => [
  ...well.timeline,
  ...(well.designs ?? []).flatMap((d): TimelineEvent[] => [
    { date: d.order.date, type: "sales order", title: `Sales order ${d.order.number}`, source: "LillyWorks", detail: `${formatMoney(orderTotal(d))} for design v${d.version}, ${d.order.po}.` },
  ]),
];

const itemLabel = (item: DesignItem) => `${item.description} (${item.partNumber})`;

/** Compared by part number; a quantity change on a kept item is called out. */
export const designChanges = (previous: Design, current: Design) => {
  const before = new Map(previous.items.map((i) => [i.partNumber, i]));
  const after = new Set(current.items.map((i) => i.partNumber));
  return {
    added: current.items.filter((i) => !before.has(i.partNumber)).map(itemLabel),
    removed: previous.items.filter((i) => !after.has(i.partNumber)).map(itemLabel),
    kept: current.items.flatMap((i) => {
      const old = before.get(i.partNumber);
      if (!old) return [];
      return [old.quantity === i.quantity ? itemLabel(i) : `${itemLabel(i)}, quantity ${old.quantity} to ${i.quantity}`];
    }),
  };
};

const allDesigns = () => allWells.flatMap((well) => (well.designs ?? []).map((design) => ({ well, design })));

/** Sales by the quarter of the order date, including quarters with none. */
export const salesByQuarter = () => {
  const quarterOf = (iso: string) => Number(iso.slice(0, 4)) * 4 + Math.floor((Number(iso.slice(5, 7)) - 1) / 3);
  const totals = new Map<number, number>();
  allDesigns().forEach(({ design }) => {
    const q = quarterOf(design.order.date);
    totals.set(q, (totals.get(q) ?? 0) + orderTotal(design));
  });
  const first = Math.min(...totals.keys());
  return Array.from({ length: quarterOf(AS_OF) - first + 1 }, (_, i) => {
    const q = first + i;
    return { label: `Q${(q % 4) + 1} ${String(Math.floor(q / 4)).slice(2)}`, value: totals.get(q) ?? 0 };
  });
};

export const productStats = (productId: string) => {
  const uses = allDesigns().flatMap(({ well, design }) => {
    const quantity = design.items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0);
    return quantity ? [{ well, design, quantity }] : [];
  });
  // Runs started while the design was current: lift runs, or the tool itself where there are none.
  const runs = uses.flatMap(({ well, design }) => {
    const next = well.designs?.find((d) => d.version === design.version + 1);
    const during = well.runs.filter(
      (r) => toTime(r.installed) >= toTime(design.date) && (!next || toTime(r.installed) < toTime(next.date)),
    );
    const lift = during.filter((r) => r.equipment === "rod pump" || r.equipment === "ESP clamp");
    return lift.length ? lift : during.filter((r) => r.equipment === "downhole tool");
  });
  return {
    uses,
    units: uses.reduce((sum, u) => sum + u.quantity, 0),
    medianRunDays: median(runs.map(runDays)),
    runCount: runs.length,
    stillRunning: runs.filter((r) => !r.pulled).length,
  };
};

export const topProducts = (count: number) =>
  products
    .map((product) => ({ product, units: productStats(product.id).units }))
    .filter((p) => p.units > 0)
    .sort((a, b) => b.units - a.units || a.product.partNumber.localeCompare(b.product.partNumber))
    .slice(0, count);

/** Equipment classes in the order the run cards and the printed overview list them. */
export const EQUIPMENT: { key: EquipmentClass; title: string }[] = [
  { key: "downhole tool", title: "Downhole tool" },
  { key: "chemical treatment", title: "Chemical treatment" },
  { key: "rod pump", title: "Rod pump" },
  { key: "ESP clamp", title: "ESP clamp" },
];

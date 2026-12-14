/**
 * All demo data lives here. Every name and value is invented.
 * Dates are ISO (YYYY-MM-DD). Run days, median run life, well status on the run
 * cards and the cross-division lead are computed from this data, not typed in.
 */

export type SourceApp = "Designer" | "Chem Tracker" | "Pump Tracker" | "Clamp Tracker";

export type BusinessSystem = "LillyWorks" | "QuickBooks Online";

export type EventType =
  | "design proposal"
  | "tool install"
  | "clamp install"
  | "chemical sample"
  | "production reading"
  | "pull"
  | "pump teardown"
  | "repair cost"
  | "sales order"
  | "invoice";

export type EquipmentClass = "downhole tool" | "chemical treatment" | "rod pump" | "ESP clamp";

export type PullReason =
  | "Pump failure"
  | "Rod part"
  | "Tubing leak"
  | "Low inflow"
  | "Electrical fault"
  | "Sand fill";

export interface TimelineEvent {
  date: string;
  type: EventType;
  title: string;
  source: SourceApp | BusinessSystem;
  detail: string;
  /** Short label for the marker on the production chart (installs and pulls). */
  marker?: string;
}

export interface Run {
  equipment: EquipmentClass;
  description: string;
  installed: string;
  /** Leave out while the equipment is still in the well. */
  pulled?: string;
  /** Why the well was pulled. Counted in the fleet "pulls by reason" chart. */
  pullReason?: PullReason;
}

export interface RunLife {
  /** Number of runs behind the curve. */
  sampleSize: number;
  /** Ascending by day. Step curve: each value holds until the next point. */
  curve: { day: number; percentRunning: number }[];
}

export interface ChemistrySample {
  date: string;
  ironPpm: number;
  manganesePpm: number;
}

export interface ProductionMonth {
  /** YYYY-MM */
  month: string;
  oilBbl: number;
  waterBbl: number;
  gasMcf: number;
}

export interface Teardown {
  date: string;
  primaryFailure: string;
  components: { name: string; condition: "Good" | "Worn" | "Failed"; note: string }[];
  /** Percentages of the recovered solids. Should total 100. */
  solids: { material: string; percent: number }[];
  inspectorComment: string;
  /** What should change in the next design. */
  recommendation?: string;
}

export interface Product {
  id: string;
  partNumber: string;
  name: string;
  unitPrice: number;
  specs: [label: string, value: string][];
}

export interface DesignItem {
  /** Set for OSI products only; links to the product page. */
  productId?: string;
  partNumber: string;
  description: string;
  supplier: "OSI" | "Operator";
  condition: "New" | "Used";
  quantity: number;
  topFt: number;
  bottomFt: number;
}

/**
 * One design version with the LillyWorks order and QuickBooks Online invoice it
 * produced. Order lines, totals and the invoice amount are computed from the OSI
 * items and catalog prices, so they always match.
 */
export interface Design {
  version: number;
  date: string;
  title: string;
  /** Top to bottom. */
  items: DesignItem[];
  order: { number: string; date: string; po: string };
  invoice: { number: string; date: string; status: "Paid" | "Open" };
}

export interface Well {
  id: string;
  name: string;
  client: string;
  liftType: string;
  apiNumber?: string;
  county?: string;
  basin?: string;
  field: FieldName;
  latitude: number;
  longitude: number;
  status: "Running" | "Pulled";
  /** Only for wells without loaded aliases: how many source apps know the well. */
  sourceAppCount?: number;
  /** One entry per source app that knows this well, spelled as that app has it. */
  aliases: { source: SourceApp; name: string }[];
  timeline: TimelineEvent[];
  runs: Run[];
  chemistry: ChemistrySample[];
  production?: ProductionMonth[];
  designs?: Design[];
  runLife?: RunLife;
  teardown?: Teardown;
}

/** "Today" for the demo. Running equipment counts days up to this date. */
export const AS_OF = "2026-12-14";

const CLIENT = "Quillfeather Operating";
const SECOND_CLIENT = "Thornwick Resources";

const detailedWells: Well[] = [
  {
    id: "juniper-ridge-14-2h",
    name: "Juniper Ridge 14-2H",
    client: CLIENT,
    liftType: "Rod pump",
    apiNumber: "42-999-00142",
    county: "Redstart County",
    basin: "Marlin Basin",
    field: "Redstart",
    latitude: 31.952,
    longitude: -103.402,
    status: "Running",
    aliases: [
      { source: "Designer", name: "Juniper Ridge #14-2H" },
      { source: "Chem Tracker", name: "JUNIPER RIDGE 14 2H" },
      { source: "Pump Tracker", name: "Juniper Rdg 14-2" },
      { source: "Clamp Tracker", name: "JR 14-2H" },
    ],
    timeline: [
      { date: "2024-01-05", type: "design proposal", title: "Design v1: ESP completion", source: "Designer", detail: "ESP string with gas separator and cable clamps." },
      { date: "2024-01-18", type: "clamp install", title: "ESP cable clamps installed", source: "Clamp Tracker", detail: "186 cross-coupling clamps run with the ESP string.", marker: "Clamps in" },
      { date: "2024-05-06", type: "pull", title: "ESP string pulled", source: "Clamp Tracker", detail: "Low inflow. 183 of 186 clamps recovered.", marker: "ESP pull" },
      { date: "2024-05-20", type: "design proposal", title: "Rod lift conversion proposed", source: "Designer", detail: "Rod pump with a gas and sand separator below the pump." },
      { date: "2024-06-12", type: "tool install", title: "Separator and rod pump run 1 installed", source: "Designer", detail: "Installed as proposed; separator set below the seating nipple.", marker: "Run 1 in" },
      { date: "2024-07-08", type: "chemical sample", title: "Baseline sample, treatment started", source: "Chem Tracker", detail: "Iron 38 ppm. Scale and corrosion program started." },
      { date: "2025-02-19", type: "pull", title: "Rod pump run 1 pulled", source: "Pump Tracker", detail: "Loss of production after 252 days.", marker: "Run 1 pull" },
      { date: "2025-02-22", type: "tool install", title: "Rod pump run 2 installed", source: "Pump Tracker", detail: "Replacement insert pump, same size.", marker: "Run 2 in" },
      { date: "2025-09-30", type: "chemical sample", title: "Treatment program ended", source: "Chem Tracker", detail: "Final sample on program: iron 18 ppm." },
      { date: "2025-12-04", type: "production reading", title: "Well test", source: "Designer", detail: "62 bbl oil, 148 bbl water, 91 mcf gas per day." },
      { date: "2026-03-10", type: "pull", title: "Rod pump run 2 pulled", source: "Pump Tracker", detail: "No pump action after 381 days. Separator pulled with the tubing.", marker: "Run 2 pull" },
      { date: "2026-03-17", type: "pump teardown", title: "Run 2 pump torn down", source: "Pump Tracker", detail: "Traveling valve failed; iron sulfide scale found." },
      { date: "2026-03-19", type: "repair cost", title: "Repair cost recorded", source: "Pump Tracker", detail: "$4,150 for parts and shop labor." },
      { date: "2026-03-19", type: "design proposal", title: "Design v3: scale-resistant string", source: "Designer", detail: "Upgraded separator and ball and seat after the teardown." },
      { date: "2026-03-24", type: "tool install", title: "Rod pump run 3 installed", source: "Pump Tracker", detail: "Rebuilt pump, upgraded ball and seat, new separator.", marker: "Run 3 in" },
      { date: "2026-11-18", type: "chemical sample", title: "Iron residual rising", source: "Chem Tracker", detail: "Iron 49 ppm with no active treatment program." },
    ],
    runs: [
      { equipment: "downhole tool", description: "Gas and sand separator", installed: "2024-06-12", pulled: "2026-03-10" },
      { equipment: "downhole tool", description: "Upgraded gas and sand separator", installed: "2026-03-24" },
      { equipment: "chemical treatment", description: "Scale and corrosion program", installed: "2024-07-08", pulled: "2025-09-30" },
      { equipment: "rod pump", description: "Insert pump, run 1", installed: "2024-06-12", pulled: "2025-02-19", pullReason: "Pump failure" },
      { equipment: "rod pump", description: "Insert pump, run 2", installed: "2025-02-22", pulled: "2026-03-10", pullReason: "Pump failure" },
      { equipment: "rod pump", description: "Insert pump, run 3", installed: "2026-03-24" },
      { equipment: "ESP clamp", description: "Cross-coupling cable clamps", installed: "2024-01-18", pulled: "2024-05-06", pullReason: "Low inflow" },
    ],
    chemistry: [
      { date: "2024-07-08", ironPpm: 38, manganesePpm: 1.4 },
      { date: "2024-11-12", ironPpm: 17, manganesePpm: 0.7 },
      { date: "2025-04-15", ironPpm: 15, manganesePpm: 0.6 },
      { date: "2025-09-30", ironPpm: 18, manganesePpm: 0.7 },
      { date: "2026-05-20", ironPpm: 36, manganesePpm: 1.2 },
      { date: "2026-11-18", ironPpm: 49, manganesePpm: 1.7 },
    ],
    production: [
      { month: "2024-01", oilBbl: 1850, waterBbl: 5200, gasMcf: 2300 },
      { month: "2024-02", oilBbl: 1640, waterBbl: 4800, gasMcf: 2100 },
      { month: "2024-03", oilBbl: 1390, waterBbl: 4300, gasMcf: 1850 },
      { month: "2024-04", oilBbl: 1050, waterBbl: 3500, gasMcf: 1450 },
      { month: "2024-05", oilBbl: 180, waterBbl: 620, gasMcf: 240 },
      { month: "2024-06", oilBbl: 1400, waterBbl: 3600, gasMcf: 1900 },
      { month: "2024-07", oilBbl: 2480, waterBbl: 5100, gasMcf: 3300 },
      { month: "2024-08", oilBbl: 2390, waterBbl: 5000, gasMcf: 3250 },
      { month: "2024-09", oilBbl: 2300, waterBbl: 4900, gasMcf: 3150 },
      { month: "2024-10", oilBbl: 2210, waterBbl: 4850, gasMcf: 3050 },
      { month: "2024-11", oilBbl: 2130, waterBbl: 4800, gasMcf: 2950 },
      { month: "2024-12", oilBbl: 2020, waterBbl: 4700, gasMcf: 2850 },
      { month: "2025-01", oilBbl: 1640, waterBbl: 4100, gasMcf: 2300 },
      { month: "2025-02", oilBbl: 610, waterBbl: 1500, gasMcf: 850 },
      { month: "2025-03", oilBbl: 2250, waterBbl: 4900, gasMcf: 3150 },
      { month: "2025-04", oilBbl: 2300, waterBbl: 4850, gasMcf: 3200 },
      { month: "2025-05", oilBbl: 2250, waterBbl: 4820, gasMcf: 3150 },
      { month: "2025-06", oilBbl: 2180, waterBbl: 4780, gasMcf: 3080 },
      { month: "2025-07", oilBbl: 2120, waterBbl: 4740, gasMcf: 3000 },
      { month: "2025-08", oilBbl: 2070, waterBbl: 4700, gasMcf: 2950 },
      { month: "2025-09", oilBbl: 2020, waterBbl: 4680, gasMcf: 2900 },
      { month: "2025-10", oilBbl: 1990, waterBbl: 4650, gasMcf: 2880 },
      { month: "2025-11", oilBbl: 1950, waterBbl: 4620, gasMcf: 2850 },
      { month: "2025-12", oilBbl: 1920, waterBbl: 4590, gasMcf: 2820 },
      { month: "2026-01", oilBbl: 1610, waterBbl: 4050, gasMcf: 2380 },
      { month: "2026-02", oilBbl: 1080, waterBbl: 2900, gasMcf: 1600 },
      { month: "2026-03", oilBbl: 520, waterBbl: 1400, gasMcf: 780 },
      { month: "2026-04", oilBbl: 2140, waterBbl: 4750, gasMcf: 3020 },
      { month: "2026-05", oilBbl: 2160, waterBbl: 4720, gasMcf: 3050 },
      { month: "2026-06", oilBbl: 2100, waterBbl: 4700, gasMcf: 2980 },
      { month: "2026-07", oilBbl: 2050, waterBbl: 4690, gasMcf: 2920 },
      { month: "2026-08", oilBbl: 2000, waterBbl: 4680, gasMcf: 2870 },
      { month: "2026-09", oilBbl: 1960, waterBbl: 4670, gasMcf: 2820 },
      { month: "2026-10", oilBbl: 1930, waterBbl: 4660, gasMcf: 2790 },
      { month: "2026-11", oilBbl: 1890, waterBbl: 4650, gasMcf: 2760 },
    ],
    runLife: {
      sampleSize: 46,
      curve: [
        { day: 0, percentRunning: 100 },
        { day: 60, percentRunning: 96 },
        { day: 120, percentRunning: 91 },
        { day: 180, percentRunning: 84 },
        { day: 240, percentRunning: 75 },
        { day: 300, percentRunning: 64 },
        { day: 360, percentRunning: 53 },
        { day: 420, percentRunning: 44 },
        { day: 480, percentRunning: 34 },
        { day: 540, percentRunning: 26 },
        { day: 630, percentRunning: 17 },
        { day: 720, percentRunning: 11 },
      ],
    },
    teardown: {
      date: "2026-03-17",
      primaryFailure: "Traveling valve ball and seat",
      components: [
        { name: "Traveling valve ball and seat", condition: "Failed", note: "Fluid cut under scale deposit" },
        { name: "Plunger", condition: "Worn", note: "Light scoring" },
        { name: "Barrel", condition: "Worn", note: "Pitting in the lower third" },
        { name: "Standing valve", condition: "Good", note: "Holds on test" },
        { name: "Pull rod", condition: "Good", note: "Straight, threads sound" },
      ],
      solids: [
        { material: "Iron sulfide", percent: 55 },
        { material: "Calcium carbonate", percent: 20 },
        { material: "Formation sand", percent: 15 },
        { material: "Other", percent: 10 },
      ],
      inspectorComment:
        "Black iron sulfide scale on the traveling valve and inside the barrel. The seat cut where scale held the ball off center. Recommend reviewing chemical treatment.",
      recommendation: "Restart chemical treatment for iron sulfide scale.",
    },
  },
  {
    id: "saltbush-flat-7-1",
    name: "Saltbush Flat 7-1",
    client: CLIENT,
    liftType: "Gas lift",
    apiNumber: "42-999-00071",
    county: "Redstart County",
    basin: "Marlin Basin",
    field: "Redstart",
    latitude: 31.918,
    longitude: -103.371,
    status: "Running",
    aliases: [
      { source: "Designer", name: "Saltbush Flat 7-1" },
      { source: "Chem Tracker", name: "SALTBUSH FLT #7-1" },
    ],
    timeline: [
      { date: "2025-08-04", type: "design proposal", title: "Separator design proposed", source: "Designer", detail: "Sand separator for the gas lift completion." },
      { date: "2025-08-27", type: "tool install", title: "Sand separator installed", source: "Designer", detail: "Set above the packer." },
      { date: "2026-10-06", type: "chemical sample", title: "Routine sample", source: "Chem Tracker", detail: "Iron 12 ppm, within range." },
    ],
    runs: [
      { equipment: "downhole tool", description: "Sand separator", installed: "2025-08-27" },
      { equipment: "chemical treatment", description: "Corrosion program", installed: "2025-09-15" },
    ],
    chemistry: [
      { date: "2025-09-15", ironPpm: 14, manganesePpm: 0.5 },
      { date: "2026-04-02", ironPpm: 11, manganesePpm: 0.4 },
      { date: "2026-10-06", ironPpm: 12, manganesePpm: 0.4 },
    ],
  },
  {
    id: "copper-wren-22-3h",
    name: "Copper Wren 22-3H",
    client: CLIENT,
    liftType: "ESP",
    apiNumber: "42-999-00223",
    county: "Larkspur County",
    basin: "Marlin Basin",
    field: "Larkspur",
    latitude: 32.121,
    longitude: -103.052,
    status: "Pulled",
    aliases: [
      { source: "Clamp Tracker", name: "COPPER WREN 22-3H" },
      { source: "Pump Tracker", name: "Cooper Wren 22-3" },
    ],
    timeline: [
      { date: "2025-11-11", type: "clamp install", title: "ESP cable clamps installed", source: "Clamp Tracker", detail: "204 cross-coupling clamps run with the ESP string." },
      { date: "2026-09-29", type: "pull", title: "ESP string pulled", source: "Pump Tracker", detail: "Electrical fault. 204 of 204 clamps recovered." },
    ],
    runs: [
      { equipment: "ESP clamp", description: "Cross-coupling cable clamps", installed: "2025-11-11", pulled: "2026-09-29", pullReason: "Electrical fault" },
    ],
    chemistry: [],
  },
];

/** Base URL of each source app. Fill these in; while empty, no links are shown. */
export const APP_LINKS: Record<"designer" | "chemTracker" | "pumpTracker" | "clampTracker", string> = {
  designer: "",
  chemTracker: "",
  pumpTracker: "",
  clampTracker: "",
};

export type FieldName = "Redstart" | "Larkspur" | "Ocotillo";

type PastRun = [equipment: EquipmentClass, days: number, reason?: PullReason];

interface SummaryInput {
  name: string;
  client: string;
  field: FieldName;
  at: [latitude: number, longitude: number];
  lift: "Rod pump" | "ESP" | "Gas lift";
  apps: number;
  /** Days of the run now in the well. Leave out for a pulled well. */
  currentDays?: number;
  /** Earlier runs, newest first. */
  past?: PastRun[];
  /** Iron sulfide share found at the last rod pump teardown, with no chemical program. */
  scalePercent?: number;
}

const DAY = 86_400_000;
const daysBefore = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) - days * DAY).toISOString().slice(0, 10);

const LIFT_EQUIPMENT = { "Rod pump": "rod pump", ESP: "ESP clamp", "Gas lift": "downhole tool" } as const;
const DESCRIPTIONS: Record<EquipmentClass, string> = {
  "rod pump": "Insert pump",
  "ESP clamp": "Cross-coupling cable clamps",
  "downhole tool": "Downhole separator",
  "chemical treatment": "Treatment program",
};

/** A well with only summary data. Run dates are laid back to back from AS_OF. */
const summaryWell = ({ name, client, field, at, lift, apps, currentDays, past = [], scalePercent }: SummaryInput): Well => {
  const installed = currentDays === undefined ? undefined : daysBefore(AS_OF, currentDays);
  const runs: Run[] = installed
    ? [{ equipment: LIFT_EQUIPMENT[lift], description: DESCRIPTIONS[LIFT_EQUIPMENT[lift]], installed }]
    : [];
  const cursor: Partial<Record<EquipmentClass, string>> = {};
  for (const [equipment, days, reason] of past) {
    const current = runs.find((r) => r.equipment === equipment && !r.pulled);
    const pulled = daysBefore(cursor[equipment] ?? current?.installed ?? daysBefore(AS_OF, 15), 5);
    cursor[equipment] = daysBefore(pulled, days);
    runs.push({ equipment, description: DESCRIPTIONS[equipment], installed: daysBefore(pulled, days), pulled, pullReason: reason });
  }
  const lastPump = runs.find((r) => r.equipment === "rod pump" && r.pulled);

  return {
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name,
    client,
    field,
    latitude: at[0],
    longitude: at[1],
    liftType: lift,
    status: installed ? "Running" : "Pulled",
    sourceAppCount: apps,
    aliases: [],
    timeline: [],
    chemistry: [],
    runs,
    teardown:
      scalePercent && lastPump?.pulled
        ? {
            date: daysBefore(lastPump.pulled, -7),
            primaryFailure: "Standing valve",
            components: [],
            solids: [
              { material: "Iron sulfide", percent: scalePercent },
              { material: "Other", percent: 100 - scalePercent },
            ],
            inspectorComment: "Iron sulfide scale on the valve. No treatment program on record.",
          }
        : undefined,
  };
};

const Q = CLIENT;
const T = SECOND_CLIENT;

const summaryWells: Well[] = [
  summaryWell({ name: "Mesquite Hollow 3-1H", client: Q, field: "Redstart", at: [31.981, -103.431], lift: "Rod pump", apps: 3, currentDays: 188, past: [["rod pump", 402, "Pump failure"], ["chemical treatment", 365]] }),
  summaryWell({ name: "Tin Cup Draw 8-2", client: Q, field: "Redstart", at: [31.934, -103.452], lift: "Rod pump", apps: 3, currentDays: 96, past: [["rod pump", 311, "Rod part"], ["rod pump", 455, "Pump failure"]] }),
  summaryWell({ name: "Vesper Mesa 11-4H", client: Q, field: "Redstart", at: [31.971, -103.362], lift: "ESP", apps: 2, currentDays: 241, past: [["ESP clamp", 298, "Electrical fault"]] }),
  summaryWell({ name: "Pale Antler 5-3", client: Q, field: "Redstart", at: [31.902, -103.419], lift: "Rod pump", apps: 2, past: [["rod pump", 274, "Tubing leak"], ["downhole tool", 640, "Sand fill"]] }),
  summaryWell({ name: "Dry Lantern 17-1H", client: Q, field: "Redstart", at: [31.962, -103.468], lift: "Gas lift", apps: 2, currentDays: 530 }),
  summaryWell({ name: "Sorrel Gap 2-2", client: Q, field: "Redstart", at: [31.889, -103.381], lift: "Rod pump", apps: 3, currentDays: 317, past: [["rod pump", 198, "Pump failure"]], scalePercent: 38 }),
  summaryWell({ name: "Kestrel Bluff 9-1H", client: Q, field: "Redstart", at: [31.941, -103.338], lift: "ESP", apps: 1, currentDays: 74, past: [["ESP clamp", 415, "Low inflow"]] }),

  summaryWell({ name: "Ember Wash 4-3H", client: Q, field: "Larkspur", at: [32.151, -103.082], lift: "ESP", apps: 2, currentDays: 205 }),
  summaryWell({ name: "Lone Thimble 12-1", client: Q, field: "Larkspur", at: [32.094, -103.091], lift: "Rod pump", apps: 3, currentDays: 362, past: [["rod pump", 487, "Rod part"], ["chemical treatment", 720]] }),
  summaryWell({ name: "Cholla Crown 6-2H", client: Q, field: "Larkspur", at: [32.142, -103.018], lift: "Rod pump", apps: 2, currentDays: 143, past: [["rod pump", 356, "Sand fill"]] }),
  summaryWell({ name: "Brassfinch 21-4", client: Q, field: "Larkspur", at: [32.083, -103.031], lift: "Gas lift", apps: 1, currentDays: 410, past: [["downhole tool", 512, "Tubing leak"]] }),
  summaryWell({ name: "Gypsum Lark 14-1H", client: Q, field: "Larkspur", at: [32.171, -103.047], lift: "ESP", apps: 2, past: [["ESP clamp", 187, "Electrical fault"]] }),
  summaryWell({ name: "Ridgeback Sage 1-3", client: T, field: "Larkspur", at: [32.108, -103.113], lift: "Rod pump", apps: 2, currentDays: 58, past: [["rod pump", 229, "Pump failure"]], scalePercent: 47 }),
  summaryWell({ name: "Owl Anvil 7-2H", client: T, field: "Larkspur", at: [32.064, -103.068], lift: "Rod pump", apps: 3, currentDays: 276, past: [["rod pump", 521, "Pump failure"]] }),

  summaryWell({ name: "Fennel Spur 10-1", client: T, field: "Ocotillo", at: [31.782, -102.981], lift: "Rod pump", apps: 2, currentDays: 402, past: [["rod pump", 344, "Tubing leak"]] }),
  summaryWell({ name: "Quartz Heron 15-3H", client: T, field: "Ocotillo", at: [31.814, -102.957], lift: "ESP", apps: 3, currentDays: 133, past: [["ESP clamp", 356, "Electrical fault"], ["downhole tool", 489, "Low inflow"]] }),
  summaryWell({ name: "Marrow Creek 18-2", client: T, field: "Ocotillo", at: [31.751, -102.962], lift: "Rod pump", apps: 1, currentDays: 219, past: [["rod pump", 438, "Rod part"]] }),
  summaryWell({ name: "Tumble Finch 3-4H", client: T, field: "Ocotillo", at: [31.801, -103.019], lift: "Gas lift", apps: 2, currentDays: 351 }),
  summaryWell({ name: "Saddle Moth 20-1", client: T, field: "Ocotillo", at: [31.737, -103.006], lift: "Rod pump", apps: 2, past: [["rod pump", 167, "Sand fill"], ["rod pump", 392, "Pump failure"]] }),
  summaryWell({ name: "Nettle Rise 13-2H", client: T, field: "Ocotillo", at: [31.829, -102.996], lift: "Rod pump", apps: 3, currentDays: 121, past: [["rod pump", 468, "Pump failure"], ["chemical treatment", 540]] }),
  summaryWell({ name: "Bramble Tank 16-3", client: T, field: "Ocotillo", at: [31.766, -102.931], lift: "ESP", apps: 1, currentDays: 289 }),
  summaryWell({ name: "Horned Plover 19-1H", client: T, field: "Ocotillo", at: [31.722, -102.968], lift: "Rod pump", apps: 2, currentDays: 34, past: [["rod pump", 385, "Rod part"]] }),
];

export const products: Product[] = [
  { id: "ccc-278", partNumber: "OSI-CCC-278", name: "Cross-coupling cable clamp", unitPrice: 38, specs: [["Tubing size", "2-7/8 in"], ["Material", "Stainless steel"], ["Cable", "Flat ESP power cable"]] },
  { id: "chk-278", partNumber: "OSI-CHK-278", name: "Tubing check valve", unitPrice: 640, specs: [["Thread", "2-7/8 in EUE"], ["Pressure rating", "5,000 psi"]] },
  { id: "gs-400", partNumber: "OSI-GS-400", name: "ESP rotary gas separator", unitPrice: 4850, specs: [["Outside diameter", "4.00 in"], ["Length", "6 ft"], ["Rate", "Up to 4,000 bbl per day"]] },
  { id: "sc-350", partNumber: "OSI-SC-350", name: "Motor-end sand screen", unitPrice: 1275, specs: [["Outside diameter", "3.50 in"], ["Length", "10 ft"], ["Slot", "0.012 in"]] },
  { id: "sn-278", partNumber: "OSI-SN-278", name: "Seating nipple", unitPrice: 185, specs: [["Thread", "2-7/8 in EUE"], ["Length", "1 ft"]] },
  { id: "tac-550", partNumber: "OSI-TAC-550", name: "Tubing anchor catcher", unitPrice: 1950, specs: [["Casing size", "5-1/2 in"], ["Release", "Right-hand"]] },
  { id: "gs-550", partNumber: "OSI-GS-550", name: "Gas and sand separator", unitPrice: 5400, specs: [["Casing size", "5-1/2 in"], ["Length", "32 ft"], ["Rate", "Up to 600 bbl per day"]] },
  { id: "gs-550x", partNumber: "OSI-GS-550X", name: "Gas and sand separator, scale-resistant", unitPrice: 6200, specs: [["Casing size", "5-1/2 in"], ["Length", "32 ft"], ["Coating", "Scale-resistant"]] },
  { id: "ss-350", partNumber: "OSI-SS-350", name: "Sand screen", unitPrice: 1150, specs: [["Outside diameter", "3.50 in"], ["Length", "20 ft"], ["Slot", "0.015 in"]] },
  { id: "mj-278", partNumber: "OSI-MJ-278", name: "Mud joint", unitPrice: 420, specs: [["Size", "2-7/8 in"], ["Length", "31 ft"]] },
  { id: "bp-278", partNumber: "OSI-BP-278", name: "Bull plug", unitPrice: 95, specs: [["Thread", "2-7/8 in EUE"]] },
  { id: "bs-225", partNumber: "OSI-BS-225", name: "Scale-resistant ball and seat kit", unitPrice: 890, specs: [["Size", "2.25 in"], ["Material", "Tungsten carbide"]] },
];

const osi = (productId: string, quantity: number, topFt: number, bottomFt: number): DesignItem => {
  const product = products.find((p) => p.id === productId)!;
  return { productId, partNumber: product.partNumber, description: product.name, supplier: "OSI", condition: "New", quantity, topFt, bottomFt };
};

const operator = (partNumber: string, description: string, condition: "New" | "Used", quantity: number, topFt: number, bottomFt: number): DesignItem => ({
  partNumber, description, supplier: "Operator", condition, quantity, topFt, bottomFt,
});

const DESIGNS: Record<string, Design[]> = {
  "juniper-ridge-14-2h": [
    {
      version: 1,
      date: "2024-01-05",
      title: "ESP completion",
      items: [
        operator("OP-TBG-2875", "Production tubing", "Used", 248, 0, 7760),
        osi("ccc-278", 186, 30, 7760),
        operator("OP-CBL-04", "ESP power cable", "Used", 1, 0, 7790),
        osi("chk-278", 1, 7760, 7762),
        operator("OP-ESP-P38", "ESP pump", "New", 1, 7790, 7840),
        osi("gs-400", 1, 7840, 7846),
        operator("OP-ESP-SL4", "ESP seal section", "New", 1, 7846, 7856),
        operator("OP-ESP-M45", "ESP motor", "Used", 1, 7856, 7885),
        osi("sc-350", 1, 7885, 7895),
      ],
      order: { number: "SO-10418", date: "2024-01-09", po: "PO-QF-2207" },
      invoice: { number: "INV-20311", date: "2024-01-12", status: "Paid" },
    },
    {
      version: 2,
      date: "2024-05-20",
      title: "Rod pump conversion",
      items: [
        operator("OP-TBG-2875", "Production tubing", "Used", 236, 0, 7480),
        operator("OP-ROD-D78", "Sucker rod string", "New", 298, 0, 7420),
        operator("OP-PMP-225", "Insert rod pump", "New", 1, 7420, 7444),
        osi("sn-278", 1, 7444, 7445),
        osi("tac-550", 1, 7480, 7483),
        osi("gs-550", 1, 7490, 7522),
        osi("ss-350", 1, 7522, 7542),
        osi("mj-278", 2, 7542, 7604),
        osi("bp-278", 1, 7604, 7605),
      ],
      order: { number: "SO-10877", date: "2024-05-28", po: "PO-QF-2391" },
      invoice: { number: "INV-20764", date: "2024-06-07", status: "Paid" },
    },
    {
      version: 3,
      date: "2026-03-19",
      title: "Scale-resistant string",
      items: [
        operator("OP-TBG-2875", "Production tubing", "Used", 236, 0, 7480),
        operator("OP-ROD-D78", "Sucker rod string", "Used", 298, 0, 7420),
        operator("OP-PMP-225", "Insert rod pump", "Used", 1, 7420, 7444),
        osi("bs-225", 1, 7441, 7442),
        osi("sn-278", 1, 7444, 7445),
        osi("tac-550", 1, 7480, 7483),
        osi("gs-550x", 1, 7490, 7522),
        osi("ss-350", 1, 7522, 7542),
        osi("mj-278", 2, 7542, 7604),
        osi("bp-278", 1, 7604, 7605),
      ],
      order: { number: "SO-12604", date: "2026-03-20", po: "PO-QF-3188" },
      invoice: { number: "INV-22517", date: "2026-03-23", status: "Open" },
    },
  ],
  "saltbush-flat-7-1": [
    {
      version: 1,
      date: "2025-08-04",
      title: "Sand separator for gas lift",
      items: [
        operator("OP-TBG-2875", "Production tubing", "Used", 205, 0, 6480),
        operator("OP-GLV-10", "Gas lift mandrel and valve", "New", 5, 1800, 6300),
        operator("OP-PKR-55", "Production packer", "New", 1, 6520, 6526),
        osi("sn-278", 1, 6480, 6481),
        osi("ss-350", 1, 6481, 6501),
        osi("mj-278", 1, 6501, 6519),
        osi("bp-278", 1, 6519, 6520),
      ],
      order: { number: "SO-11962", date: "2025-08-06", po: "PO-QF-2904" },
      invoice: { number: "INV-21848", date: "2025-08-20", status: "Paid" },
    },
  ],
  "copper-wren-22-3h": [
    {
      version: 1,
      date: "2025-10-28",
      title: "ESP completion",
      items: [
        operator("OP-TBG-2875", "Production tubing", "New", 266, 0, 8310),
        osi("ccc-278", 204, 30, 8310),
        osi("chk-278", 1, 8310, 8312),
        operator("OP-ESP-P38", "ESP pump", "New", 1, 8340, 8390),
        operator("OP-ESP-M45", "ESP motor", "New", 1, 8406, 8435),
      ],
      order: { number: "SO-12233", date: "2025-10-30", po: "PO-QF-3019" },
      invoice: { number: "INV-22140", date: "2025-11-06", status: "Paid" },
    },
  ],
};

export const wells: Well[] = [
  ...detailedWells.map((w) => ({ ...w, designs: DESIGNS[w.id] })),
  ...summaryWells,
];

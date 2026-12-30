/**
 * The printed well overview: two US Letter pages that exist only on paper.
 * Colors are fixed (see print.css) so dark mode never reaches the printout,
 * and nothing here is measured from the screen.
 */
import React from "react";
import { createPortal } from "react-dom";
import type { ProductionMonth, Well } from "./fixture";
import {
  chemicalLead,
  currentRunDays,
  EQUIPMENT,
  formatDate,
  formatMoney,
  medianRunLife,
  runDays,
  runsOf,
  salesFigures,
  salesOf,
  toTime,
} from "./derive";
import "./print.css";

const SERIES = [
  { key: "oilBbl", name: "Oil (bbl)", color: "#14532d", dash: undefined },
  { key: "waterBbl", name: "Water (bbl)", color: "#1d4ed8", dash: "8 4" },
  { key: "gasMcf", name: "Gas (mcf)", color: "#9a3412", dash: "2 3" },
] as const;

const WIDTH = 720;

const Chart: React.FC<{ well: Well; months: ProductionMonth[] }> = ({ well, months }) => {
  const m = { left: 48, right: 12, top: 40, bottom: 20 };
  const height = 260;
  const cutHeight = 96;
  const [endYear, endMonth] = months[months.length - 1].month.split("-").map(Number);
  const start = toTime(`${months[0].month}-01`);
  const end = Date.UTC(endYear, endMonth, 15);
  const x = (time: number) => m.left + ((time - start) / (end - start)) * (WIDTH - m.left - m.right);
  const xs = months.map((p) => x(toTime(`${p.month}-15`)));
  const max = Math.ceil(Math.max(...months.flatMap((p) => SERIES.map((s) => p[s.key]))) / 2000) * 2000;
  const y = (v: number) => m.top + (1 - v / max) * (height - m.top - m.bottom);
  const cuts = months.map((p) => (p.waterBbl / (p.oilBbl + p.waterBbl)) * 100);
  const cutMin = Math.floor((Math.min(...cuts) - 2) / 10) * 10;
  const cutMax = Math.ceil((Math.max(...cuts) + 2) / 10) * 10;
  const cutY = (v: number) => 6 + (1 - (v - cutMin) / (cutMax - cutMin)) * (cutHeight - 28);
  const path = (values: number[], scale: (v: number) => number) =>
    values.map((v, i) => `${i ? "L" : "M"}${xs[i]},${scale(v)}`).join("");
  const years = [...new Set(months.map((p) => p.month.slice(0, 4)))];
  const yearTicks = (bottom: number) =>
    years.map((year) => (
      <text key={year} x={x(toTime(`${year}-01-01`))} y={bottom}>{`Jan ${year}`}</text>
    ));
  const liftRuns = well.runs.filter((r) => r.equipment === "rod pump" || r.equipment === "ESP clamp");
  const markers = well.timeline.filter((e) => e.type === "tool install" || e.type === "clamp install" || e.type === "pull");

  return (
    <div className="wp-block">
      <ul className="wp-legend">
        {SERIES.map((s) => (
          <li key={s.key}>
            <svg width="28" height="8"><line x1="0" x2="28" y1="4" y2="4" strokeWidth={2.5} stroke={s.color} strokeDasharray={s.dash} /></svg>
            {s.name}
          </li>
        ))}
        <li><svg width="18" height="10"><rect width="18" height="10" fill="#000" opacity={0.12} /></svg>Lift run active</li>
        <li><svg width="18" height="10"><line x1="0" x2="18" y1="5" y2="5" stroke="#000" /></svg>Install</li>
        <li><svg width="18" height="10"><line x1="0" x2="18" y1="5" y2="5" stroke="#000" strokeDasharray="4 3" /></svg>Pull</li>
      </ul>
      <svg width={WIDTH} height={height} role="img" aria-label="Monthly oil, water and gas production">
        {liftRuns.map((r) => {
          const from = Math.max(x(toTime(r.installed)), m.left);
          const to = r.pulled ? x(toTime(r.pulled)) : WIDTH - m.right;
          return <rect key={r.installed} x={from} y={m.top} width={Math.max(0, to - from)} height={height - m.top - m.bottom} fill="#000" opacity={0.07} />;
        })}
        {Array.from({ length: max / 2000 + 1 }, (_, i) => i * 2000).map((v) => (
          <g key={v}>
            <line x1={m.left} x2={WIDTH - m.right} y1={y(v)} y2={y(v)} stroke="#d4d4d4" />
            <text x={m.left - 6} y={y(v) + 3} textAnchor="end">{v.toLocaleString("en-US")}</text>
          </g>
        ))}
        {markers.map((e) => {
          const isPull = e.type === "pull";
          const at = x(toTime(e.date));
          return (
            <g key={`${e.date}-${e.type}`}>
              <line x1={at} x2={at} y1={isPull ? 6 : 20} y2={height - m.bottom} stroke="#444" strokeDasharray={isPull ? "4 3" : undefined} />
              <text x={at + (isPull ? -3 : 3)} y={isPull ? 12 : 28} textAnchor={isPull ? "end" : "start"}>{e.marker ?? e.title}</text>
            </g>
          );
        })}
        {SERIES.map((s) => (
          <path key={s.key} d={path(months.map((p) => p[s.key]), y)} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dash} />
        ))}
        {yearTicks(height - 6)}
      </svg>
      <p className="wp-caption">Water cut (%)</p>
      <svg width={WIDTH} height={cutHeight} role="img" aria-label="Water cut percent by month">
        {[cutMin, (cutMin + cutMax) / 2, cutMax].map((v) => (
          <g key={v}>
            <line x1={m.left} x2={WIDTH - m.right} y1={cutY(v)} y2={cutY(v)} stroke="#d4d4d4" />
            <text x={m.left - 6} y={cutY(v) + 3} textAnchor="end">{v}%</text>
          </g>
        ))}
        <path d={path(cuts, cutY)} fill="none" stroke="#000" strokeWidth={1.5} />
        {yearTicks(cutHeight - 4)}
      </svg>
    </div>
  );
};

const Page: React.FC<{ number: number; printed: string; children: React.ReactNode }> = ({ number, printed, children }) => (
  <div className="wp-page">
    {children}
    <footer>
      <span>Well Passport overview</span>
      <span>Printed {printed}</span>
      <span>Page {number} of 2</span>
      <strong>Sample data</strong>
    </footer>
  </div>
);

const PrintOverview: React.FC<{ well: Well }> = ({ well }) => {
  const printed = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const current = currentRunDays(well);
  const median = well.runLife && medianRunLife(well.runLife);
  const sales = [...salesOf(well)].reverse();
  const lifetime = salesFigures(well).lifetime;
  const design = well.designs?.[well.designs.length - 1];
  const designInWell = design && well.runs.some((r) => !r.pulled && toTime(r.installed) >= toTime(design.date));
  const teardown = well.teardown;
  const lead = chemicalLead(well);

  const figures: [label: string, value: string, note?: string][] = [
    ["Current run", current === undefined ? "None" : `${current} days`],
    [
      "Median run life, similar wells",
      median === undefined ? "Not available" : `${median} days`,
      well.runLife && `Sample of ${well.runLife.sampleSize}`,
    ],
    ["Completed runs", String(well.runs.filter((r) => r.pulled).length), "All equipment"],
    ["Lifetime sales", sales.length ? formatMoney(lifetime) : "None on record"],
  ];

  return createPortal(
    <div className="wp-print">
      <Page number={1} printed={printed}>
        <header>
          <h1>{well.name}</h1>
          <dl>
            {[
              ["Client", well.client],
              ["Lift type", well.liftType],
              ["API number", well.apiNumber],
              ["County", well.county],
              ["Basin", well.basin],
            ].filter(([, value]) => value).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {well.aliases.length > 0 && (
            <p>Known as: {well.aliases.map((a) => `${a.name} (${a.source})`).join("; ")}</p>
          )}
        </header>

        <div className="wp-figures wp-block">
          {figures.map(([label, value, note]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              {note && <span>{note}</span>}
            </div>
          ))}
        </div>

        <h2>Production</h2>
        {well.production ? <Chart well={well} months={well.production} /> : <p>No production history for this well.</p>}

        <section className="wp-block">
          <h2>Current runs</h2>
          <table>
            <thead>
              <tr><th>Equipment</th><th>Installed</th><th>Status</th><th className="wp-num">Days</th></tr>
            </thead>
            <tbody>
              {EQUIPMENT.map(({ key, title }) => {
                const run = runsOf(well, key)[0];
                return (
                  <tr key={key}>
                    <td>{title}</td>
                    <td>{run ? formatDate(run.installed) : "—"}</td>
                    <td>{run ? (run.pulled ? `Pulled ${formatDate(run.pulled)}` : "Running") : "No record"}</td>
                    <td className="wp-num">{run ? runDays(run) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </Page>

      <Page number={2} printed={printed}>
        <section className="wp-block">
          <h2>{designInWell ? "Installed design" : "Latest design on record"}</h2>
          {design ? (
            <>
              <p>{`Version ${design.version}, ${design.title}, ${formatDate(design.date)}`}</p>
              <table>
                <thead>
                  <tr>
                    <th>Part number</th><th>Description</th><th>Supplier</th><th>New or used</th>
                    <th className="wp-num">Qty</th><th className="wp-num">Depth (ft)</th>
                  </tr>
                </thead>
                <tbody>
                  {design.items.map((item) => (
                    <tr key={item.partNumber}>
                      <td>{item.partNumber}</td>
                      <td>{item.description}</td>
                      <td>{item.supplier}</td>
                      <td>{item.condition}</td>
                      <td className="wp-num">{item.quantity}</td>
                      <td className="wp-num">{`${item.topFt.toLocaleString("en-US")} – ${item.bottomFt.toLocaleString("en-US")}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p>No designs for this well.</p>
          )}
        </section>

        <section className="wp-block">
          <h2>Last teardown</h2>
          {teardown ? (
            <>
              <p>{formatDate(teardown.date)}. Primary failed component: <strong>{teardown.primaryFailure}</strong></p>
              <p className="wp-caption">Solids composition</p>
              <ul className="wp-bars">
                {teardown.solids.map((s) => (
                  <li key={s.material}>
                    <span>{s.material}</span>
                    <span className="wp-track"><span className="wp-bar" style={{ width: `${s.percent}%` }} /></span>
                    <span className="wp-num">{s.percent}%</span>
                  </li>
                ))}
              </ul>
              <p>Inspector's comment: {teardown.inspectorComment}</p>
            </>
          ) : (
            <p>No pump teardown for this well.</p>
          )}
        </section>

        <section className="wp-block">
          <h2>Sales history</h2>
          {sales.length ? (
            <table>
              <thead>
                <tr><th>Date</th><th>Order number</th><th className="wp-num">Total</th></tr>
              </thead>
              <tbody>
                {sales.map(({ design: d, total }) => (
                  <tr key={d.order.number}>
                    <td>{formatDate(d.order.date)}</td>
                    <td>{d.order.number}</td>
                    <td className="wp-num">{formatMoney(total)}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={2}><strong>Lifetime total</strong></td>
                  <td className="wp-num"><strong>{formatMoney(lifetime)}</strong></td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p>No sales orders for this well.</p>
          )}
        </section>

        {lead && (
          <section className="wp-block wp-lead">
            <h2>Cross-division lead: no active chemical program</h2>
            <ul>
              <li>Teardown on {formatDate(lead.teardownDate)}: {lead.scalePercent}% of recovered solids were iron sulfide.</li>
              <li>
                {lead.lastProgramEnded
                  ? `The last chemical program ended on ${formatDate(lead.lastProgramEnded)}.`
                  : "No chemical program is on record."}
              </li>
              {lead.latestSample && (
                <li>Latest iron residual: {lead.latestSample.ironPpm} ppm on {formatDate(lead.latestSample.date)}.</li>
              )}
            </ul>
            <p>Rule that fired: a teardown found iron sulfide and the well has no active chemical program.</p>
          </section>
        )}
      </Page>
    </div>,
    document.body,
  );
};

export default PrintOverview;

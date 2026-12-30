import React, { useState } from "react";
import type { ProductionMonth, Well } from "./fixture";
import { toTime } from "./derive";
import { nearest, pointerX, TimelineMarkers, useWidth } from "./charts";

const SERIES = [
  { key: "oilBbl", name: "Oil", unit: "bbl", line: "stroke-chart-3", dot: "fill-chart-3" },
  { key: "waterBbl", name: "Water", unit: "bbl", line: "stroke-chart-1", dot: "fill-chart-1" },
  { key: "gasMcf", name: "Gas", unit: "mcf", line: "stroke-chart-2", dot: "fill-chart-2" },
] as const;

const AXIS = "fill-text-muted text-xs";

const monthLabel = (month: string) =>
  new Date(toTime(`${month}-01`)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", year: "numeric" });

const waterCut = (m: ProductionMonth) => Math.round((m.waterBbl / (m.oilBbl + m.waterBbl)) * 1000) / 10;

/** Monthly volumes with install and pull markers, and water cut under it on the same time axis. */
const ProductionChart: React.FC<{ well: Well; months: ProductionMonth[] }> = ({ well, months }) => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const m = { left: 60, right: 52, top: 44, bottom: 40 };
  const height = 320;
  const cutHeight = 140;

  const [endYear, endMonth] = months[months.length - 1].month.split("-").map(Number);
  const start = toTime(`${months[0].month}-01`);
  const end = Date.UTC(endYear, endMonth, 15);
  const x = (time: number) => m.left + ((time - start) / (end - start)) * (width - m.left - m.right);
  const xs = months.map((p) => x(toTime(`${p.month}-15`)));

  const max = Math.ceil(Math.max(...months.flatMap((p) => SERIES.map((s) => p[s.key]))) / 2000) * 2000;
  const y = (v: number) => m.top + (1 - v / max) * (height - m.top - m.bottom);
  const cuts = months.map(waterCut);
  const cutMin = Math.floor((Math.min(...cuts) - 2) / 10) * 10;
  const cutMax = Math.ceil((Math.max(...cuts) + 2) / 10) * 10;
  const cutY = (v: number) => 8 + (1 - (v - cutMin) / (cutMax - cutMin)) * (cutHeight - 48);

  const liftRuns = well.runs.filter((r) => r.equipment === "rod pump" || r.equipment === "ESP clamp");
  const years = [...new Set(months.map((p) => p.month.slice(0, 4)))];
  const point = hover === null ? null : months[hover];

  const hoverProps = {
    onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => setHover(nearest(xs, pointerX(e))),
    onPointerLeave: () => setHover(null),
  };

  const path = (values: number[], scale: (v: number) => number) =>
    values.map((v, i) => `${i ? "L" : "M"}${xs[i]},${scale(v)}`).join("");

  const yearTicks = (bottom: number) =>
    years.map((year) => (
      <text key={year} x={x(toTime(`${year}-01-01`))} y={bottom} className={AXIS}>{`Jan ${year}`}</text>
    ));

  return (
    <div ref={ref} className="flex flex-col gap-2">
      <ul className="flex flex-wrap items-center gap-4 text-sm">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <svg width="18" height="8" aria-hidden="true"><line x1="0" x2="18" y1="4" y2="4" strokeWidth={3} className={s.line} /></svg>
            {s.name} ({s.unit})
          </li>
        ))}
        <li className="flex items-center gap-2 text-text-muted">
          <svg width="18" height="12" aria-hidden="true"><rect width="18" height="12" className="fill-text opacity-10" /></svg>
          Lift run active
        </li>
        <li className="flex items-center gap-2 text-text-muted">
          <svg width="18" height="12" aria-hidden="true"><line x1="0" x2="18" y1="6" y2="6" strokeWidth={1.5} className="stroke-text" /></svg>
          Install
        </li>
        <li className="flex items-center gap-2 text-text-muted">
          <svg width="18" height="12" aria-hidden="true"><line x1="0" x2="18" y1="6" y2="6" strokeWidth={1.5} strokeDasharray="4 3" className="stroke-text" /></svg>
          Pull
        </li>
      </ul>
      <p className="min-h-5 text-sm font-semibold" aria-live="off">
        {point
          ? `${monthLabel(point.month)}: oil ${point.oilBbl.toLocaleString("en-US")} bbl, water ${point.waterBbl.toLocaleString("en-US")} bbl, gas ${point.gasMcf.toLocaleString("en-US")} mcf, water cut ${waterCut(point)}%`
          : <span className="font-normal text-text-muted">Hover the chart to read a month</span>}
      </p>

      <svg width={width} height={height} role="img" aria-label="Monthly oil, water and gas production with install and pull markers" {...hoverProps}>
        {liftRuns.map((r) => {
          const from = Math.max(x(toTime(r.installed)), m.left);
          const to = r.pulled ? x(toTime(r.pulled)) : width - m.right;
          return <rect key={r.installed} x={from} y={m.top} width={Math.max(0, to - from)} height={height - m.top - m.bottom} className="fill-text opacity-[0.07]" />;
        })}
        {Array.from({ length: max / 2000 + 1 }, (_, i) => i * 2000).map((v) => (
          <g key={v}>
            <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} className="stroke-border" />
            <text x={m.left - 8} y={y(v) + 4} textAnchor="end" className={AXIS}>{v.toLocaleString("en-US")}</text>
          </g>
        ))}
        <text transform={`translate(12, ${(m.top + height - m.bottom) / 2}) rotate(-90)`} textAnchor="middle" className={AXIS}>
          Per month (bbl; gas mcf)
        </text>
        {yearTicks(height - 22)}
        <text x={(m.left + width - m.right) / 2} y={height - 4} textAnchor="middle" className={AXIS}>Month</text>
        <TimelineMarkers events={well.timeline} x={x} bottom={height - m.bottom} />
        {SERIES.map((s) => (
          <g key={s.key}>
            <path d={path(months.map((p) => p[s.key]), y)} fill="none" strokeWidth={2} strokeLinejoin="round" className={s.line} />
            <text x={xs[xs.length - 1] + 8} y={y(months[months.length - 1][s.key]) + 4} className="fill-text text-xs">{s.name}</text>
          </g>
        ))}
        {hover !== null && point && (
          <g>
            <line x1={xs[hover]} x2={xs[hover]} y1={m.top} y2={height - m.bottom} className="stroke-text" />
            {SERIES.map((s) => (
              <circle key={s.key} cx={xs[hover]} cy={y(point[s.key])} r={5} strokeWidth={2} className={`${s.dot} stroke-surface`} />
            ))}
          </g>
        )}
      </svg>

      <h3 className="font-semibold">Water cut (%)</h3>
      <svg width={width} height={cutHeight} role="img" aria-label="Water cut percent by month" {...hoverProps}>
        {[cutMin, (cutMin + cutMax) / 2, cutMax].map((v) => (
          <g key={v}>
            <line x1={m.left} x2={width - m.right} y1={cutY(v)} y2={cutY(v)} className="stroke-border" />
            <text x={m.left - 8} y={cutY(v) + 4} textAnchor="end" className={AXIS}>{v}%</text>
          </g>
        ))}
        <path d={path(cuts, cutY)} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-chart-1" />
        {hover !== null && <circle cx={xs[hover]} cy={cutY(cuts[hover])} r={5} strokeWidth={2} className="fill-chart-1 stroke-surface" />}
        {yearTicks(cutHeight - 22)}
        <text x={(m.left + width - m.right) / 2} y={cutHeight - 4} textAnchor="middle" className={AXIS}>Month</text>
      </svg>

      <table className="sr-only">
        <caption>Monthly production</caption>
        <thead><tr><th>Month</th><th>Oil bbl</th><th>Water bbl</th><th>Gas mcf</th><th>Water cut %</th></tr></thead>
        <tbody>
          {months.map((p) => (
            <tr key={p.month}><td>{p.month}</td><td>{p.oilBbl}</td><td>{p.waterBbl}</td><td>{p.gasMcf}</td><td>{waterCut(p)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProductionChart;

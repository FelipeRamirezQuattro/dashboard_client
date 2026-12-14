import React, { useEffect, useRef, useState } from "react";
import type { ChemistrySample, RunLife, TimelineEvent } from "./fixture";
import { formatDate, percentRunningAt, toTime } from "./derive";

/** Measures the container so SVG text renders at its true size. */
export const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
};

export const nearest = (values: number[], target: number) =>
  values.reduce((best, v, i) => (Math.abs(v - target) < Math.abs(values[best] - target) ? i : best), 0);

export const pointerX = (e: React.PointerEvent<SVGSVGElement>) =>
  e.clientX - e.currentTarget.getBoundingClientRect().left;

const AXIS = "fill-text-muted text-xs";

export const SurvivalChart: React.FC<{ runLife: RunLife; currentDay?: number }> = ({
  runLife,
  currentDay,
}) => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const { curve } = runLife;
  const height = 260;
  const m = { top: 28, right: 16, bottom: 40, left: 44 };
  const maxDay = Math.max(curve[curve.length - 1].day, currentDay ?? 0);
  const x = (day: number) => m.left + (day / maxDay) * (width - m.left - m.right);
  const y = (pct: number) => m.top + (1 - pct / 100) * (height - m.top - m.bottom);
  const path = curve
    .map((p, i) => (i === 0 ? `M${x(p.day)},${y(p.percentRunning)}` : `H${x(p.day)}V${y(p.percentRunning)}`))
    .join("");
  const point = hover === null ? null : curve[hover];
  const labelLeft = currentDay !== undefined && x(currentDay) > width / 2;

  return (
    <div ref={ref}>
      <p className="h-5 text-sm text-text-muted" aria-hidden="true">
        {point ? `Day ${point.day}: ${point.percentRunning}% still running` : "Percent still running"}
      </p>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label="Survival curve: percent of rod pumps in similar wells still running, by days in service"
        onPointerMove={(e) => setHover(nearest(curve.map((p) => x(p.day)), pointerX(e)))}
        onPointerLeave={() => setHover(null)}
      >
        {[0, 25, 50, 75, 100].map((pct) => (
          <g key={pct}>
            <line x1={m.left} x2={width - m.right} y1={y(pct)} y2={y(pct)} className="stroke-border" />
            <text x={m.left - 8} y={y(pct) + 4} textAnchor="end" className={AXIS}>{pct}%</text>
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((i) => {
          const day = Math.round((maxDay / 4) * i);
          return (
            <text key={i} x={x(day)} y={height - 22} textAnchor={i === 4 ? "end" : "middle"} className={AXIS}>{day}</text>
          );
        })}
        <text x={(m.left + width - m.right) / 2} y={height - 4} textAnchor="middle" className={AXIS}>Days in service</text>
        <path d={path} fill="none" className="stroke-chart-1" strokeWidth={2} strokeLinejoin="round" />
        {currentDay !== undefined && (
          <g>
            <line x1={x(currentDay)} x2={x(currentDay)} y1={m.top - 8} y2={y(0)} className="stroke-text" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={x(currentDay) + (labelLeft ? -6 : 6)} y={m.top - 12} textAnchor={labelLeft ? "end" : "start"} className="fill-text text-xs font-semibold">
              This run: day {currentDay}
            </text>
            <circle cx={x(currentDay)} cy={y(percentRunningAt(runLife, currentDay))} r={5} className="fill-text stroke-surface" strokeWidth={2} />
          </g>
        )}
        {point && <circle cx={x(point.day)} cy={y(point.percentRunning)} r={5} className="fill-chart-1 stroke-surface" strokeWidth={2} />}
      </svg>
      <table className="sr-only">
        <caption>Percent still running by day</caption>
        <thead><tr><th>Day</th><th>Percent still running</th></tr></thead>
        <tbody>{curve.map((p) => <tr key={p.day}><td>{p.day}</td><td>{p.percentRunning}</td></tr>)}</tbody>
      </table>
    </div>
  );
};

/** Two panels on a shared date axis: iron and manganese differ too much in scale for one. */
export const ChemistryChart: React.FC<{ samples: ChemistrySample[] }> = ({ samples }) => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const times = samples.map((s) => toTime(s.date));
  const first = Math.min(...times);
  const span = Math.max(...times) - first || 1;
  const m = { left: 36, right: 16 };
  const x = (t: number) => m.left + ((t - first) / span) * (width - m.left - m.right);

  const panel = (title: string, values: number[], color: { line: string; dot: string }) => {
    const height = 110;
    const peak = Math.max(...values);
    const step = peak > 10 ? 20 : 2;
    const max = Math.max(step, Math.ceil((peak * 1.1) / step) * step);
    const y = (v: number) => 8 + (1 - v / max) * (height - 32);
    return (
      <figure>
        <figcaption className="text-sm font-semibold text-text">{title}</figcaption>
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${title} by sample date`}
          onPointerMove={(e) => setHover(nearest(times.map(x), pointerX(e)))}
          onPointerLeave={() => setHover(null)}
        >
          {[0, max / 2, max].map((v) => (
            <g key={v}>
              <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} className="stroke-border" />
              <text x={m.left - 6} y={y(v) + 4} textAnchor="end" className={AXIS}>{Number(v.toFixed(1))}</text>
            </g>
          ))}
          <path d={values.map((v, i) => `${i ? "L" : "M"}${x(times[i])},${y(v)}`).join("")} fill="none" className={color.line} strokeWidth={2} strokeLinejoin="round" />
          {values.map((v, i) => (
            <circle key={samples[i].date} cx={x(times[i])} cy={y(v)} r={hover === i ? 6 : 4} className={`${color.dot} stroke-surface`} strokeWidth={2} />
          ))}
          <text x={m.left} y={height - 4} className={AXIS}>{formatDate(samples[0].date)}</text>
          <text x={width - m.right} y={height - 4} textAnchor="end" className={AXIS}>{formatDate(samples[samples.length - 1].date)}</text>
        </svg>
      </figure>
    );
  };

  const point = hover === null ? null : samples[hover];

  return (
    <div ref={ref} className="flex flex-col gap-2">
      <p className="h-5 text-sm text-text-muted" aria-hidden="true">
        {point ? `${formatDate(point.date)}: iron ${point.ironPpm} ppm, manganese ${point.manganesePpm} ppm` : "Residuals in ppm"}
      </p>
      {panel("Iron (ppm)", samples.map((s) => s.ironPpm), { line: "stroke-chart-1", dot: "fill-chart-1" })}
      {panel("Manganese (ppm)", samples.map((s) => s.manganesePpm), { line: "stroke-chart-2", dot: "fill-chart-2" })}
      <table className="sr-only">
        <caption>Chemistry samples</caption>
        <thead><tr><th>Date</th><th>Iron ppm</th><th>Manganese ppm</th></tr></thead>
        <tbody>{samples.map((s) => <tr key={s.date}><td>{s.date}</td><td>{s.ironPpm}</td><td>{s.manganesePpm}</td></tr>)}</tbody>
      </table>
    </div>
  );
};

/** Horizontal bars with the value at the tip. */
export const BarChart: React.FC<{ label: string; data: { label: string; value: number }[]; unit?: string }> = ({
  label,
  data,
  unit = "",
}) => {
  const [ref, width] = useWidth();
  const rowHeight = 28;
  const labelWidth = 136;
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div ref={ref}>
      <svg width={width} height={data.length * rowHeight} role="list" aria-label={label}>
        {data.map((d, i) => {
          const length = Math.max(4, (d.value / max) * (width - labelWidth - 72));
          return (
            <g key={d.label} role="listitem" aria-label={`${d.label}: ${d.value}${unit}`} transform={`translate(0, ${i * rowHeight})`}>
              <text x={0} y={18} className="fill-text text-sm">{d.label}</text>
              <path d={`M${labelWidth},6h${length - 4}q4,0 4,4v8q0,4 -4,4h${4 - length}z`} className="fill-chart-1" />
              <text x={labelWidth + length + 8} y={18} className="fill-text-muted text-sm tabular-nums">{d.value}{unit}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/** Install (solid) and pull (dashed) lines. Pull labels sit on the upper row, installs below. */
export const TimelineMarkers: React.FC<{ events: TimelineEvent[]; x: (time: number) => number; bottom: number }> = ({
  events,
  x,
  bottom,
}) => (
  <>
    {events
      .filter((e) => e.type === "tool install" || e.type === "clamp install" || e.type === "pull")
      .map((e) => {
        const isPull = e.type === "pull";
        const at = x(toTime(e.date));
        return (
          <g key={`${e.date}-${e.type}`}>
            <title>{`${e.title}, ${e.date}`}</title>
            <line x1={at} x2={at} y1={isPull ? 14 : 30} y2={bottom} strokeWidth={1.5} strokeDasharray={isPull ? "4 3" : undefined} className="stroke-text opacity-60" />
            <text x={at + (isPull ? -4 : 4)} y={isPull ? 18 : 34} textAnchor={isPull ? "end" : "start"} className="fill-text text-xs">
              {e.marker ?? e.title}
            </text>
          </g>
        );
      })}
  </>
);

/** Vertical columns. Non-zero values are written above their column. */
export const ColumnChart: React.FC<{
  label: string;
  data: { label: string; value: number }[];
  format: (value: number) => string;
}> = ({ label, data, format }) => {
  const [ref, width] = useWidth();
  const height = 200;
  const max = Math.max(...data.map((d) => d.value), 1);
  const slot = width / data.length;
  const bar = Math.min(24, slot - 6);

  return (
    <div ref={ref}>
      <svg width={width} height={height} role="list" aria-label={label}>
        <line x1={0} x2={width} y1={height - 22} y2={height - 22} className="stroke-border" />
        {data.map((d, i) => {
          const length = (d.value / max) * (height - 44);
          const center = slot * i + slot / 2;
          return (
            <g key={d.label} role="listitem" aria-label={`${d.label}: ${format(d.value)}`}>
              <title>{`${d.label}: ${format(d.value)}`}</title>
              <rect x={center - bar / 2} y={height - 22 - length} width={bar} height={length} className="fill-chart-1" />
              {d.value > 0 && (
                <text x={center} y={height - 28 - length} textAnchor="middle" className="fill-text text-xs">
                  {slot < 56 ? `$${(d.value / 1000).toFixed(1)}k` : format(d.value)}
                </text>
              )}
              <text x={center} y={height - 6} textAnchor="middle" className="fill-text-muted text-xs">{d.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

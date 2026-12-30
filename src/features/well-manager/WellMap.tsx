import React, { useState } from "react";
import { Link } from "react-router-dom";
import { wells as allWells, type Well } from "./fixture";
import { mapStatus, MAP_STATUS_LABEL, type MapStatus } from "./derive";
import { useWidth } from "./charts";

const PAD = 40;
const GRID = 0.1;

/** Shape and color both carry the status. */
const Mark: React.FC<{ status: MapStatus; size?: number }> = ({ status, size = 7 }) => {
  if (status === "running") return <circle r={size} strokeWidth={1.5} className="fill-chart-1 stroke-surface" />;
  if (status === "pulled") {
    return <rect x={-size} y={-size} width={size * 2} height={size * 2} strokeWidth={1.5} className="fill-chart-5 stroke-surface" />;
  }
  return <path d={`M0,${-size - 2}L${size + 2},${size}H${-size - 2}Z`} strokeWidth={1.5} className="fill-chart-2 stroke-surface" />;
};

export const MapLegend: React.FC = () => (
  <ul className="flex flex-wrap gap-4 text-sm">
    {(Object.keys(MAP_STATUS_LABEL) as MapStatus[]).map((status) => (
      <li key={status} className="flex items-center gap-2">
        <svg width="18" height="18" viewBox="-10 -10 20 20" aria-hidden="true"><Mark status={status} /></svg>
        {MAP_STATUS_LABEL[status]}
      </li>
    ))}
  </ul>
);

/**
 * Offline map drawn from coordinates. The extent always comes from all wells, so
 * positions stay put while the search filters.
 */
const WellMap: React.FC<{ wells: Well[]; highlight?: string; height?: number }> = ({ wells, highlight, height = 440 }) => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<Well | null>(null);
  const locator = highlight !== undefined;
  const pad = locator ? 16 : PAD;

  const lats = allWells.map((w) => w.latitude);
  const lons = allWells.map((w) => w.longitude);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  // A degree of longitude is shorter than a degree of latitude away from the equator.
  const squeeze = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const scale = Math.min(
    (width - pad * 2) / ((maxLon - minLon) * squeeze),
    (height - pad * 2) / (maxLat - minLat),
  );
  const x = (lon: number) => width / 2 + (lon - (minLon + maxLon) / 2) * squeeze * scale;
  const y = (lat: number) => height / 2 - (lat - (minLat + maxLat) / 2) * scale;

  const lines = (from: number, to: number) =>
    Array.from({ length: Math.floor(to / GRID) - Math.ceil(from / GRID) + 1 }, (_, i) => (Math.ceil(from / GRID) + i) * GRID);
  const halfLon = width / 2 / (squeeze * scale);
  const halfLat = height / 2 / scale;
  const gridLons = lines((minLon + maxLon) / 2 - halfLon, (minLon + maxLon) / 2 + halfLon);
  const gridLats = lines((minLat + maxLat) / 2 - halfLat, (minLat + maxLat) / 2 + halfLat);

  const fields = [...new Set(allWells.map((w) => w.field))].map((field) => {
    const inField = allWells.filter((w) => w.field === field);
    return {
      field,
      x: x(inField.reduce((sum, w) => sum + w.longitude, 0) / inField.length),
      y: y(Math.max(...inField.map((w) => w.latitude))) - 14,
    };
  });

  // Highlighted well last, so it draws on top.
  const ordered = [...wells].sort((a, b) => Number(a.id === highlight) - Number(b.id === highlight));

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={height} role="group" aria-label={locator ? "Well location" : "Well map"} className="rounded-card border border-border bg-surface">
        {gridLons.map((lon) => (
          <g key={lon}>
            <line x1={x(lon)} x2={x(lon)} y1={0} y2={height} className="stroke-border opacity-50" />
            {!locator && x(lon) < width - 52 && <text x={x(lon) + 3} y={height - 6} className="fill-text-muted text-xs">{Math.abs(lon).toFixed(1)}° W</text>}
          </g>
        ))}
        {gridLats.map((lat) => (
          <g key={lat}>
            <line x1={0} x2={width} y1={y(lat)} y2={y(lat)} className="stroke-border opacity-50" />
            {!locator && <text x={4} y={y(lat) - 3} className="fill-text-muted text-xs">{lat.toFixed(1)}° N</text>}
          </g>
        ))}
        {fields.map((f) => (
          <text key={f.field} x={f.x} y={Math.max(12, f.y)} textAnchor="middle" className="fill-text-muted text-xs font-semibold">
            {locator ? f.field : `${f.field} Field`}
          </text>
        ))}
        <g transform={`translate(${width - 20}, 26)`} aria-label="North is up">
          <path d="M0,-16L6,4L0,0L-6,4Z" className="fill-text" />
          <text y={17} textAnchor="middle" className="fill-text text-xs font-semibold">N</text>
        </g>
        {ordered.map((w) => {
          const status = mapStatus(w);
          const marker = (
            <>
              {w.id === highlight && <circle r={14} fill="none" strokeWidth={2} className="stroke-text" />}
              <circle r={11} fill="transparent" />
              <Mark status={status} size={locator ? (w.id === highlight ? 6 : 3) : 7} />
            </>
          );
          return (
            <g key={w.id} transform={`translate(${x(w.longitude)}, ${y(w.latitude)})`} className={locator && w.id !== highlight ? "opacity-50" : undefined}>
              {locator ? (
                marker
              ) : (
                <Link
                  to={`/well-manager/wells/${w.id}`}
                  aria-label={`${w.name}, ${MAP_STATUS_LABEL[status]}`}
                  onPointerEnter={() => setHover(w)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(w)}
                  onBlur={() => setHover(null)}
                >
                  {marker}
                </Link>
              )}
            </g>
          );
        })}
      </svg>
      {hover && (
        <div
          role="status"
          className="pointer-events-none absolute z-10 whitespace-nowrap rounded-control border border-border bg-surface px-2 py-1 text-sm shadow"
          style={{
            left: x(hover.longitude),
            top: y(hover.latitude) - 14,
            transform: `translate(${x(hover.longitude) > width / 2 ? "-100%" : "0"}, -100%)`,
          }}
        >
          <span className="font-semibold">{hover.name}</span> · {MAP_STATUS_LABEL[mapStatus(hover)]}
        </div>
      )}
    </div>
  );
};

export default WellMap;

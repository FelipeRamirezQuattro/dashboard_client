import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatCard,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@odessa-separator/ui";
import { ChevronDown, ChevronRight } from "lucide-react";
import { AS_OF, type Well } from "./fixture";
import { formatDate, formatMoney, runDays, runsOf, salesFigures, salesOf, toTime } from "./derive";
import { TimelineMarkers, useWidth } from "./charts";

/** The current cycle: from the latest design to what the last teardown says comes next. */
export const FullCircle: React.FC<{ well: Well }> = ({ well }) => {
  const sale = salesOf(well)[0];
  if (!sale) return null;
  const { design, total } = sale;
  const run = [...runsOf(well, "rod pump"), ...runsOf(well, "ESP clamp"), ...runsOf(well, "downhole tool")].find(
    (r) => toTime(r.installed) >= toTime(design.date),
  );

  const steps = [
    { title: "Quoted", date: design.date, reference: `Design v${design.version}`, source: "Designer" },
    { title: "Sold", date: design.order.date, reference: `${design.order.number}, ${formatMoney(total)}`, source: "LillyWorks" },
    { title: "Invoiced", date: design.invoice.date, reference: `${design.invoice.number}, ${design.invoice.status}`, source: "QuickBooks Online" },
    { title: "Installed", date: run?.installed, reference: run?.description ?? "Not installed yet", source: "Pump Tracker" },
    {
      title: "Performed",
      date: run ? (run.pulled ?? AS_OF) : undefined,
      reference: run ? `${runDays(run)} ${run.pulled ? "days run" : "days running"}` : "No run yet",
      source: run?.equipment === "ESP clamp" ? "Clamp Tracker" : "Pump Tracker",
    },
    {
      title: "Next design",
      date: well.teardown?.date,
      reference: well.teardown?.recommendation ?? "No teardown recommendation yet",
      source: "Pump Tracker",
    },
  ];

  return (
    <section aria-labelledby="circle-heading" className="flex flex-col gap-3">
      <h2 id="circle-heading" className="text-xl font-semibold">The full circle</h2>
      <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {steps.map((step, i) => (
          <li key={step.title} className="flex flex-col gap-1 rounded-card border border-border border-t-4 border-t-accent bg-surface p-3">
            <span className="font-semibold">{`${i + 1}. ${step.title}`}</span>
            <span className="text-sm text-text-muted">{step.date ? formatDate(step.date) : "—"}</span>
            <span className="text-sm">{step.reference}</span>
            <span className="mt-auto pt-1 text-xs text-text-muted">{step.source}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};

const CumulativeSales: React.FC<{ well: Well }> = ({ well }) => {
  const [ref, width] = useWidth();
  const orders = [...salesOf(well)].reverse();
  const points = orders.map((o, i) => ({
    date: o.design.order.date,
    number: o.design.order.number,
    total: orders.slice(0, i + 1).reduce((sum, x) => sum + x.total, 0),
  }));
  const height = 240;
  const m = { left: 64, right: 72, top: 44, bottom: 24 };
  const firstDate = [...well.timeline.map((e) => e.date), ...points.map((p) => p.date)].sort()[0];
  const start = toTime(`${firstDate.slice(0, 4)}-01-01`);
  const x = (time: number) => m.left + ((time - start) / (toTime(AS_OF) - start)) * (width - m.left - m.right);
  const last = points[points.length - 1];
  const max = Math.ceil(last.total / 10000) * 10000;
  const y = (v: number) => m.top + (1 - v / max) * (height - m.top - m.bottom);
  const path = `M${m.left},${y(0)}` + points.map((p) => `H${x(toTime(p.date))}V${y(p.total)}`).join("") + `H${x(toTime(AS_OF))}`;
  const years = Array.from(
    { length: Number(AS_OF.slice(0, 4)) - Number(firstDate.slice(0, 4)) + 1 },
    (_, i) => Number(firstDate.slice(0, 4)) + i,
  );

  return (
    <div ref={ref}>
      <h3 className="font-semibold">Cumulative sales</h3>
      <svg width={width} height={height} role="img" aria-label={`Cumulative sales, reaching ${formatMoney(last.total)}`}>
        {[0, max / 2, max].map((v) => (
          <g key={v}>
            <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} className="stroke-border" />
            <text x={m.left - 8} y={y(v) + 4} textAnchor="end" className="fill-text-muted text-xs">{formatMoney(v)}</text>
          </g>
        ))}
        {years.map((year) => (
          <text key={year} x={x(toTime(`${year}-01-01`))} y={height - 6} className="fill-text-muted text-xs">{`Jan ${year}`}</text>
        ))}
        <TimelineMarkers events={well.timeline} x={x} bottom={height - m.bottom} />
        <path d={path} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-chart-1" />
        {points.map((p) => (
          <circle key={p.number} cx={x(toTime(p.date))} cy={y(p.total)} r={5} strokeWidth={2} className="fill-chart-1 stroke-surface">
            <title>{`${p.number}, ${formatDate(p.date)}: total ${formatMoney(p.total)}`}</title>
          </circle>
        ))}
        <text x={x(toTime(AS_OF)) + 6} y={y(last.total) + 4} className="fill-text text-xs font-semibold">{formatMoney(last.total)}</text>
      </svg>
    </div>
  );
};

export const SalesHistory: React.FC<{ well: Well }> = ({ well }) => {
  const [open, setOpen] = useState<string | null>(null);
  const sales = salesOf(well);
  const figures = salesFigures(well);

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Sales history</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {sales.length === 0 ? (
          <p className="text-sm text-text-muted">No sales orders for this well.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <StatCard label="Lifetime sales for this well" value={formatMoney(figures.lifetime)} />
              <StatCard label="Number of orders" value={figures.orders} />
              <StatCard
                label="Sales per day of run life"
                value={figures.perRunDay === undefined ? "—" : formatMoney(figures.perRunDay)}
                description={
                  figures.runDays
                    ? `${formatMoney(figures.lifetime)} over ${figures.runDays.toLocaleString("en-US")} ESP and rod pump run days`
                    : "No ESP or rod pump runs"
                }
              />
            </div>
            <Table>
              <TableCaption className="sr-only">Sales orders, newest first</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Order number</TableHead>
                  <TableHead>Design</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Invoice status</TableHead>
                  <TableHead>Source</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.map(({ design, lines, total }) => {
                  const expanded = open === design.order.number;
                  const Icon = expanded ? ChevronDown : ChevronRight;
                  return (
                    <React.Fragment key={design.order.number}>
                      <TableRow>
                        <TableCell className="whitespace-nowrap">{formatDate(design.order.date)}</TableCell>
                        <TableCell>
                          <button
                            type="button"
                            className="flex items-center gap-1 font-semibold text-link underline"
                            aria-expanded={expanded}
                            onClick={() => setOpen(expanded ? null : design.order.number)}
                          >
                            <Icon className="size-4" aria-hidden="true" />
                            {design.order.number}
                          </button>
                        </TableCell>
                        <TableCell>{`v${design.version}`}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatMoney(total)}</TableCell>
                        <TableCell>{design.invoice.number}</TableCell>
                        <TableCell>
                          <Badge variant={design.invoice.status === "Paid" ? "success" : "warning"}>{design.invoice.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <span className="flex flex-wrap gap-1">
                            <Badge variant="neutral">LillyWorks</Badge>
                            <Badge variant="neutral">QuickBooks Online</Badge>
                          </span>
                        </TableCell>
                      </TableRow>
                      {expanded && (
                        <TableRow>
                          <TableCell colSpan={7} className="bg-surface-muted">
                            <p className="mb-2 text-sm text-text-muted">{`${design.order.po} · invoiced ${formatDate(design.invoice.date)} for ${formatMoney(total)}`}</p>
                            <table className="w-full text-sm">
                              <caption className="sr-only">Lines of order {design.order.number}</caption>
                              <thead>
                                <tr className="text-left text-text-muted">
                                  <th>Part number</th><th>Description</th><th className="text-right">Qty</th><th className="text-right">Unit price</th><th className="text-right">Line total</th>
                                </tr>
                              </thead>
                              <tbody>
                                {lines.map((line) => (
                                  <tr key={line.partNumber}>
                                    <td className="py-1">{line.partNumber}</td>
                                    <td><Link to={`/demo/products/${line.productId}`} className="text-link underline">{line.description}</Link></td>
                                    <td className="text-right tabular-nums">{line.quantity}</td>
                                    <td className="text-right tabular-nums">{formatMoney(line.unitPrice)}</td>
                                    <td className="text-right tabular-nums">{formatMoney(line.total)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
            <CumulativeSales well={well} />
          </>
        )}
      </CardContent>
    </Card>
  );
};

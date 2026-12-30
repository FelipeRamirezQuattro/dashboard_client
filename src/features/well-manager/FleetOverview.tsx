import React from "react";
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
import { wells } from "./fixture";
import { fleetKpis, formatMoney, medianDaysByClass, pullsByReason, salesByQuarter, topProducts } from "./derive";
import { BarChart, ColumnChart } from "./charts";

const SYSTEMS = [
  ["Designer", "Sync built"],
  ["Chem Tracker", "Sync built"],
  ["Pump Tracker", "Sync built"],
  ["Clamp Tracker", "Sync built"],
  ["LillyWorks", "Planned"],
] as const;

export const ConnectedSystems: React.FC = () => (
  <section aria-labelledby="systems-heading" className="flex flex-col gap-3">
    <h2 id="systems-heading" className="text-xl font-semibold">Connected systems</h2>
    <ul className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
      {SYSTEMS.map(([name, status]) => (
        <li key={name}>
          <Card className="h-full">
            <CardContent className="flex h-full flex-col justify-between gap-2 pt-4">
              <span className="font-semibold">{name}</span>
              {name === "LillyWorks" && <span className="text-sm text-text-muted">Source of record for sales orders</span>}
              <Badge variant={status === "Sync built" ? "success" : "neutral"} className="self-start">{status}</Badge>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  </section>
);

const FleetOverview: React.FC = () => {
  const kpis = fleetKpis(wells);
  return (
    <section aria-labelledby="fleet-heading" className="flex flex-col gap-3">
      <h2 id="fleet-heading" className="text-xl font-semibold">Fleet overview</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total wells" value={kpis.totalWells} />
        <StatCard label="Wells with a run in progress" value={kpis.wellsRunning} />
        <StatCard
          label="Median rod pump run life"
          value={`${kpis.medianRodPumpDays ?? "—"} days`}
          description={`${kpis.completedRodPumpRuns} completed runs in this fleet`}
        />
        <StatCard label="Open cross-division leads" value={kpis.openLeads} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle as="h3">Pulls by reason</CardTitle></CardHeader>
          <CardContent><BarChart label="Number of pulls by pull reason" data={pullsByReason(wells)} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle as="h3">Median run days by equipment</CardTitle></CardHeader>
          <CardContent><BarChart label="Median run days by equipment class" data={medianDaysByClass(wells)} unit=" days" /></CardContent>
        </Card>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle as="h3">Sales by quarter</CardTitle></CardHeader>
          <CardContent>
            <ColumnChart label="Sales by quarter of order date" data={salesByQuarter()} format={formatMoney} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle as="h3">Top five OSI products by units</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableCaption className="sr-only">Top five OSI products by units sold</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Part number</TableHead>
                  <TableHead className="text-right">Units</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topProducts(5).map(({ product, units }) => (
                  <TableRow key={product.id}>
                    <TableCell><Link to={`/well-manager/products/${product.id}`} className="text-link underline">{product.name}</Link></TableCell>
                    <TableCell>{product.partNumber}</TableCell>
                    <TableCell className="text-right tabular-nums">{units}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default FleetOverview;

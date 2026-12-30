import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Badge,
  EmptyState,
  SearchInput,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@odessa-separator/ui";
import { wells } from "./fixture";
import { chemicalLead, currentRunDays, sourceCount } from "./derive";
import FleetOverview, { ConnectedSystems } from "./FleetOverview";
import WellMap, { MapLegend } from "./WellMap";

/** Ignores case and punctuation, so "jr 14 2" finds "JR 14-2H". */
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

const WellSearch: React.FC = () => {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const matches = wells.filter((w) =>
    [w.name, ...w.aliases.map((a) => a.name)].some((n) => normalize(n).includes(normalize(query))),
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">Wells</h1>
      <ConnectedSystems />
      <FleetOverview />
      <h2 className="mt-2 text-xl font-semibold">Well search</h2>
      <SearchInput
        aria-label="Search wells by name or alias"
        placeholder="Search by well name or alias"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-text-muted">{matches.length} of {wells.length} wells</p>
        <MapLegend />
      </div>
      <WellMap wells={matches} />
      {matches.length === 0 ? (
        <EmptyState title="No wells match" description="Try another name or alias." />
      ) : (
        <Table>
          <TableCaption className="sr-only">Wells</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Lift type</TableHead>
              <TableHead>Source apps</TableHead>
              <TableHead>Current run (days)</TableHead>
              <TableHead>Current status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {matches.map((w) => (
              <TableRow
                key={w.id}
                className="cursor-pointer hover:bg-surface-muted"
                onClick={() => navigate(`/well-manager/wells/${w.id}`)}
              >
                <TableCell>
                  <Link to={`/well-manager/wells/${w.id}`} className="font-semibold text-link underline">{w.name}</Link>
                </TableCell>
                <TableCell>{w.client}</TableCell>
                <TableCell>{w.liftType}</TableCell>
                <TableCell>{sourceCount(w)}</TableCell>
                <TableCell className="tabular-nums">{currentRunDays(w) ?? "—"}</TableCell>
                <TableCell>
                  <span className="flex flex-wrap gap-2">
                    <Badge variant={w.status === "Running" ? "success" : "neutral"}>{w.status}</Badge>
                    {chemicalLead(w) && <Badge variant="accent">Lead flagged</Badge>}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default WellSearch;

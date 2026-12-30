import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@odessa-separator/ui";
import type { Design, Well } from "./fixture";
import { designChanges, findProduct, formatDate } from "./derive";
import { useWidth } from "./charts";

const feet = (value: number) => value.toLocaleString("en-US");

/** Schematic, not to scale: one block per tool, top to bottom. */
const Wellbore: React.FC<{ design: Design }> = ({ design }) => {
  const [ref, width] = useWidth();
  const block = 48;
  const gap = 4;
  const height = design.items.length * (block + gap) + 8;

  return (
    <div ref={ref}>
      <svg width={width} height={height} role="group" aria-label={`Wellbore string for design version ${design.version}`}>
        <line x1={2} x2={2} y1={0} y2={height} strokeWidth={4} className="stroke-border" />
        <line x1={width - 2} x2={width - 2} y1={0} y2={height} strokeWidth={4} className="stroke-border" />
        {design.items.map((item, i) => {
          const isOsi = item.supplier === "OSI";
          const content = (
            <>
              <rect width={width - 24} height={block} strokeWidth={1.5} className={isOsi ? "fill-chart-1/15 stroke-chart-1" : "fill-surface-muted stroke-chart-5"} />
              <rect width={6} height={block} className={isOsi ? "fill-chart-1" : "fill-chart-5"} />
              <text x={16} y={20} className="fill-text text-sm font-semibold">{item.description}</text>
              <text x={16} y={38} className="fill-text-muted text-xs">
                {`${item.partNumber} · ${item.supplier} · ${feet(item.topFt)} to ${feet(item.bottomFt)} ft`}
              </text>
            </>
          );
          return (
            <g key={item.partNumber} transform={`translate(12, ${4 + i * (block + gap)})`}>
              {item.productId ? (
                <Link to={`/well-manager/products/${item.productId}`} aria-label={`${item.description}, ${item.partNumber}, OSI product`}>
                  {content}
                </Link>
              ) : (
                content
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const ChangeList: React.FC<{ title: string; items: string[] }> = ({ title, items }) => (
  <div>
    <h4 className="font-semibold">{`${title} (${items.length})`}</h4>
    <p className="text-sm text-text-muted">{items.length ? items.join("; ") : "None"}</p>
  </div>
);

const ProductMatrix: React.FC<{ designs: Design[] }> = ({ designs }) => {
  const ids = [...new Set(designs.flatMap((d) => d.items.flatMap((i) => (i.productId ? [i.productId] : []))))];
  return (
    <div>
      <h3 className="mb-2 font-semibold">Products by design and date</h3>
      <Table>
        <TableCaption className="sr-only">OSI product quantity in each design version</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>OSI product</TableHead>
            {designs.map((d) => (
              <TableHead key={d.version} className="text-right">{`v${d.version}, ${formatDate(d.date)}`}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {ids.map((id) => {
            const product = findProduct(id)!;
            return (
              <TableRow key={id}>
                <TableCell>
                  <Link to={`/well-manager/products/${id}`} className="text-link underline">{product.name}</Link>
                  <span className="ml-2 text-sm text-text-muted">{product.partNumber}</span>
                </TableCell>
                {designs.map((d) => (
                  <TableCell key={d.version} className="text-right tabular-nums">
                    {d.items.find((i) => i.productId === id)?.quantity ?? "—"}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};

const DesignsSection: React.FC<{ well: Well }> = ({ well }) => {
  const designs = well.designs ?? [];
  const [version, setVersion] = useState(designs.length ? designs[designs.length - 1].version : 0);
  const index = designs.findIndex((d) => d.version === version);
  const design = designs[index];
  const previous = designs[index - 1];
  const changes = design && previous ? designChanges(previous, design) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Designs by date</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!design ? (
          <p className="text-sm text-text-muted">No designs for this well.</p>
        ) : (
          <>
            <div role="group" aria-label="Design version" className="flex flex-wrap gap-2">
              {designs.map((d) => (
                <Button
                  key={d.version}
                  variant={d.version === version ? "primary" : "outline"}
                  aria-pressed={d.version === version}
                  onClick={() => setVersion(d.version)}
                >
                  {`v${d.version} · ${formatDate(d.date)} · ${d.title}`}
                </Button>
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="min-w-0">
                <Wellbore design={design} />
              </div>
              <div className="min-w-0">
                <Table>
                  <TableCaption className="sr-only">Items in design version {design.version}</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Part number</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>New or used</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Depth (ft)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {design.items.map((item) => (
                      <TableRow key={item.partNumber}>
                        <TableCell className="whitespace-nowrap">{item.partNumber}</TableCell>
                        <TableCell>
                          {item.productId ? (
                            <Link to={`/well-manager/products/${item.productId}`} className="text-link underline">{item.description}</Link>
                          ) : (
                            item.description
                          )}
                        </TableCell>
                        <TableCell><Badge variant={item.supplier === "OSI" ? "info" : "neutral"}>{item.supplier}</Badge></TableCell>
                        <TableCell>{item.condition}</TableCell>
                        <TableCell className="text-right tabular-nums">{item.quantity}</TableCell>
                        <TableCell className="whitespace-nowrap text-right tabular-nums">{`${feet(item.topFt)} – ${feet(item.bottomFt)}`}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
            <div className="rounded-card border border-border bg-surface-muted p-3">
              <h3 className="mb-2 font-semibold">What changed</h3>
              {changes ? (
                <div className="grid gap-3 md:grid-cols-3">
                  <ChangeList title="Added" items={changes.added} />
                  <ChangeList title="Removed" items={changes.removed} />
                  <ChangeList title="Kept" items={changes.kept} />
                </div>
              ) : (
                <p className="text-sm text-text-muted">First design on record. There is no earlier version to compare.</p>
              )}
            </div>
            <ProductMatrix designs={designs} />
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default DesignsSection;

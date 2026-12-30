import React, { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  StatCard,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@odessa-separator/ui";
import { findProduct, formatDate, formatMoney, productStats } from "./derive";

const ProductPage: React.FC = () => {
  const { id = "" } = useParams();
  const product = findProduct(id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!product) {
    return (
      <EmptyState title="Product not found" description="This product is not in the sample data.">
        <Link to="/well-manager" className="text-link underline">Back to well search</Link>
      </EmptyState>
    );
  }

  const stats = productStats(product.id);

  return (
    <div className="flex flex-col gap-6">
      <Link to="/well-manager" className="self-start text-sm text-link underline">Back to well search</Link>
      <header>
        <h1 className="text-3xl font-semibold">{product.name}</h1>
        <p className="text-text-muted">{product.partNumber}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Units sold" value={stats.units} />
        <StatCard
          label="Median run days"
          value={stats.medianRunDays === undefined ? "—" : `${stats.medianRunDays} days`}
          description={`${stats.runCount} runs with this product, ${stats.stillRunning} still running (counted to date)`}
        />
        <StatCard label="Wells" value={new Set(stats.uses.map((u) => u.well.id)).size} />
      </div>
      <Card>
        <CardHeader><CardTitle as="h2">Specs</CardTitle></CardHeader>
        <CardContent>
          <dl className="grid gap-3 sm:grid-cols-4">
            {[...product.specs, ["Unit price", formatMoney(product.unitPrice)]].map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-text-muted">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle as="h2">Where it appears</CardTitle></CardHeader>
        <CardContent>
          {stats.uses.length === 0 ? (
            <p className="text-sm text-text-muted">Not in any design on record.</p>
          ) : (
            <Table>
              <TableCaption className="sr-only">Wells and design versions with this product</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Well</TableHead>
                  <TableHead>Design version</TableHead>
                  <TableHead>Design date</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.uses.map(({ well, design, quantity }) => (
                  <TableRow key={`${well.id}-${design.version}`}>
                    <TableCell><Link to={`/well-manager/wells/${well.id}`} className="text-link underline">{well.name}</Link></TableCell>
                    <TableCell>{`v${design.version}, ${design.title}`}</TableCell>
                    <TableCell>{formatDate(design.date)}</TableCell>
                    <TableCell className="text-right tabular-nums">{quantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductPage;

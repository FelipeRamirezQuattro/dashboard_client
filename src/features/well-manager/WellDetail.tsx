import React, { useEffect, useMemo, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Chip,
  EmptyState,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@odessa-separator/ui";
import {
  Activity,
  ArrowUpFromLine,
  ShoppingCart,
  DraftingCompass,
  FlaskConical,
  Link2,
  MessageSquare,
  Printer,
  Microscope,
  Receipt,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { wells, type BusinessSystem, type EventType, type SourceApp, type Well } from "./fixture";
import {
  appLink,
  chemicalLead,
  EQUIPMENT,
  formatDate,
  medianRunLife,
  percentRunningAt,
  runDays,
  runsOf,
  sourceCount,
  timelineOf,
  toTime,
} from "./derive";
import { BarChart, ChemistryChart, SurvivalChart } from "./charts";
import ProductionChart from "./ProductionChart";
import WellMap from "./WellMap";
import DesignsSection from "./DesignsSection";
import { FullCircle, SalesHistory } from "./SalesSections";
import { useChatbotContext, usePageAssistant } from "../chatbot/ChatbotContext";
import { scrollToSection } from "./scrollToSection";
import PrintOverview from "./PrintOverview";
import { wellAssistant, type SectionId } from "./assistant";

const EVENT_ICONS: Record<EventType, LucideIcon> = {
  "design proposal": DraftingCompass,
  "tool install": Wrench,
  "clamp install": Link2,
  "chemical sample": FlaskConical,
  "production reading": Activity,
  pull: ArrowUpFromLine,
  "pump teardown": Microscope,
  "repair cost": Receipt,
  "sales order": ShoppingCart,
};

const CONDITION_VARIANT = { Good: "success", Worn: "warning", Failed: "danger" } as const;

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <Card>
    <CardHeader>
      <CardTitle as="h2">{title}</CardTitle>
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

/** A section the "Ask this well" sources can scroll to. */
const Anchor: React.FC<{ id: SectionId; children: React.ReactNode }> = ({ id, children }) => (
  <div id={id} className="scroll-mt-4 rounded-card">{children}</div>
);

const NoData: React.FC<{ text: string }> = ({ text }) => <p className="text-sm text-text-muted">{text}</p>;

/** Renders nothing until the app has a base URL in APP_LINKS. */
const OpenInApp: React.FC<{ source: SourceApp | BusinessSystem }> = ({ source }) => {
  const url = appLink(source);
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm text-link underline">
      Open in {source}
    </a>
  );
};

const IdentityHeader: React.FC<{ well: Well; onAsk: () => void }> = ({ well, onAsk }) => (
  <header className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
    <div className="flex min-w-0 flex-col gap-3">
    <div className="flex flex-wrap items-center gap-3">
      <h1 className="text-3xl font-semibold">{well.name}</h1>
      <Button id="ask-button" onClick={onAsk}>
        <MessageSquare className="size-4" aria-hidden="true" />
        Ask this well
      </Button>
      <Button variant="outline" onClick={() => window.print()}>
        <Printer className="size-4" aria-hidden="true" />
        Print overview
      </Button>
    </div>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {[
        ["Client", well.client],
        ["Lift type", well.liftType],
        ["API number", well.apiNumber],
        ["County", well.county],
        ["Basin", well.basin],
        ["Field", well.field],
      ].filter(([, value]) => value).map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-text-muted">{label}</dt>
          <dd className="font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-text-muted">Known as</span>
      {well.aliases.map((a) => (
        <span key={a.source} className="flex items-center gap-2">
          <Chip>{`${a.source}: ${a.name}`}</Chip>
          <OpenInApp source={a.source} />
        </span>
      ))}
      {well.aliases.length === 0 && (
        <span className="text-sm">{sourceCount(well)} source apps (spellings not in this sample)</span>
      )}
    </div>
    </div>
    <div>
      <WellMap wells={wells} highlight={well.id} height={200} />
    </div>
  </header>
);

const Timeline: React.FC<{ well: Well }> = ({ well }) => (
  <Section title="Timeline">
    {timelineOf(well).length === 0 && <NoData text="No events loaded for this well." />}
    <ol className="flex flex-col">
      {timelineOf(well)
        .sort((a, b) => toTime(a.date) - toTime(b.date))
        .map((e, i, all) => {
          const Icon = EVENT_ICONS[e.type];
          return (
            <li key={`${e.date}-${e.title}`} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {i < all.length - 1 && <span className="w-px grow bg-border" aria-hidden="true" />}
              </div>
              <div className="flex-1 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <time dateTime={e.date} className="w-28 text-sm text-text-muted">{formatDate(e.date)}</time>
                  <span className="font-semibold">{e.title}</span>
                  <Badge variant="neutral">{e.source}</Badge>
                  <OpenInApp source={e.source} />
                </div>
                <p className="text-sm text-text-muted">{e.detail}</p>
              </div>
            </li>
          );
        })}
    </ol>
  </Section>
);

const CurrentRuns: React.FC<{ well: Well }> = ({ well }) => (
  <section aria-labelledby="runs-heading" className="flex flex-col gap-3">
    <h2 id="runs-heading" className="text-xl font-semibold">Current runs</h2>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {EQUIPMENT.map(({ key, title }) => {
        const [latest, ...earlier] = runsOf(well, key);
        return (
          <Card key={key}>
            <CardHeader>
              <CardTitle as="h3">{title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {latest ? (
                <>
                  <Badge variant={latest.pulled ? "neutral" : "success"} className="self-start">
                    {latest.pulled ? "Pulled" : "Running"}
                  </Badge>
                  <p className="text-sm">{latest.description}</p>
                  <p>
                    <span className="text-3xl font-semibold">{runDays(latest)}</span>{" "}
                    <span className="text-sm text-text-muted">{latest.pulled ? "days run" : "days running"}</span>
                  </p>
                  <p className="text-sm text-text-muted">
                    Installed {formatDate(latest.installed)}
                    {latest.pulled && <>, pulled {formatDate(latest.pulled)}</>}
                  </p>
                  {earlier.length > 0 && (
                    <p className="text-sm text-text-muted">
                      Earlier runs: {[...earlier].reverse().map((r) => `${runDays(r)} days`).join(", ")}
                    </p>
                  )}
                </>
              ) : (
                <NoData text="No record for this well." />
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  </section>
);

const RunLifeSection: React.FC<{ well: Well }> = ({ well }) => {
  const current = runsOf(well, "rod pump").find((r) => !r.pulled);
  const day = current && runDays(current);
  return (
    <Section title="Run life">
      {well.runLife ? (
        <>
          <SurvivalChart runLife={well.runLife} currentDay={day} />
          <p className="mt-2 font-semibold">
            Median run life in similar wells: {medianRunLife(well.runLife) ?? "not reached"} days (sample of {well.runLife.sampleSize})
          </p>
          {day !== undefined && (
            <p className="text-sm text-text-muted">
              At day {day}, {percentRunningAt(well.runLife, day)}% of similar runs were still running.
            </p>
          )}
        </>
      ) : (
        <NoData text="No rod pump run life comparison for this well." />
      )}
    </Section>
  );
};

const Chemistry: React.FC<{ well: Well }> = ({ well }) => {
  const samples = [...well.chemistry].sort((a, b) => toTime(a.date) - toTime(b.date));
  const latest = samples[samples.length - 1];
  return (
    <Section title="Chemistry">
      {latest ? (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="min-w-0">
            <ChemistryChart samples={samples} />
          </div>
          <dl className="flex flex-col gap-3">
            <div>
              <dt className="text-sm text-text-muted">Latest sample</dt>
              <dd className="font-semibold">{formatDate(latest.date)}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Iron</dt>
              <dd className="text-3xl font-semibold">{latest.ironPpm} ppm</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Manganese</dt>
              <dd className="text-3xl font-semibold">{latest.manganesePpm} ppm</dd>
            </div>
          </dl>
        </div>
      ) : (
        <NoData text="No chemistry samples for this well." />
      )}
    </Section>
  );
};

const LastTeardown: React.FC<{ well: Well }> = ({ well }) => {
  const t = well.teardown;
  return (
    <Section title="Last teardown">
      {t ? (
        <div className="flex flex-col gap-4">
          <p>
            <span className="text-sm text-text-muted">{formatDate(t.date)}. Primary failed component:</span>{" "}
            <span className="font-semibold">{t.primaryFailure}</span>
          </p>
          {t.components.length > 0 && (
          <Table>
            <TableCaption className="sr-only">Component condition</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Component</TableHead>
                <TableHead>Condition</TableHead>
                <TableHead>Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {t.components.map((c) => (
                <TableRow key={c.name}>
                  <TableCell>{c.name}</TableCell>
                  <TableCell><Badge variant={CONDITION_VARIANT[c.condition]}>{c.condition}</Badge></TableCell>
                  <TableCell>{c.note}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
          <div>
            <h3 className="mb-2 font-semibold">Solids composition</h3>
            <BarChart label="Solids composition" unit="%" data={t.solids.map((x) => ({ label: x.material, value: x.percent }))} />
          </div>
          <blockquote className="border-l-4 border-border pl-3">
            <p className="text-sm text-text-muted">Inspector's comment</p>
            <p>{t.inspectorComment}</p>
          </blockquote>
        </div>
      ) : (
        <NoData text="No pump teardown for this well." />
      )}
    </Section>
  );
};

const CrossDivisionLead: React.FC<{ well: Well }> = ({ well }) => {
  const lead = chemicalLead(well);
  if (!lead) return null;
  return (
    <Card className="border-2 border-accent">
      <CardHeader>
        <Badge variant="accent" className="self-start">Cross-division lead</Badge>
        <CardTitle as="h2">Lead for the chemical division: no active chemical program</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <ul className="list-disc pl-5">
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
        <p className="text-sm text-text-muted">
          Rule that fired: a teardown found iron sulfide and the well has no active chemical program.
        </p>
      </CardContent>
    </Card>
  );
};

const WellDetail: React.FC = () => {
  const { id } = useParams();
  const well = wells.find((w) => w.id === id);
  const { openChat, closeChat } = useChatbotContext();
  // Layout makes a new closeChat on every render; a ref keeps the assistant stable.
  const closeChatRef = useRef(closeChat);
  closeChatRef.current = closeChat;
  // The Dashboard chatbot answers this well's questions from its records; the rest go to the normal assistant.
  const assistant = useMemo(
    () =>
      well
        ? wellAssistant(well, (section) => {
            // On a phone the chat covers the page, so close it to show the section.
            if (window.innerWidth < 640) closeChatRef.current();
            scrollToSection(section);
          })
        : null,
    [well],
  );
  usePageAssistant(assistant);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!well) {
    return (
      <EmptyState title="Well not found" description="This well is not in the sample data.">
        <Link to="/well-manager" className="text-link underline">Back to well search</Link>
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Link to="/well-manager" className="self-start text-sm text-link underline">Back to well search</Link>
      <IdentityHeader well={well} onAsk={openChat} />
      <FullCircle well={well} />
      <Section title="Production">
        {well.production ? (
          <ProductionChart key={well.id} well={well} months={well.production} />
        ) : (
          <NoData text="No production history for this well." />
        )}
      </Section>
      <Timeline well={well} />
      <Anchor id="well-runs"><CurrentRuns well={well} /></Anchor>
      <Anchor id="well-run-life"><RunLifeSection well={well} /></Anchor>
      <Anchor id="well-chemistry"><Chemistry well={well} /></Anchor>
      <Anchor id="well-teardown"><LastTeardown well={well} /></Anchor>
      <CrossDivisionLead well={well} />
      <Anchor id="well-designs"><DesignsSection key={`designs-${well.id}`} well={well} /></Anchor>
      <Anchor id="well-sales"><SalesHistory key={`sales-${well.id}`} well={well} /></Anchor>
      <PrintOverview well={well} />
    </div>
  );
};

export default WellDetail;

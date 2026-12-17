import { Link, createFileRoute } from '@tanstack/react-router';
import dayjs from 'dayjs';
import Footer from '../components/Footer';
import { SiteHeader } from '../components/layout/SiteHeader';
import { LineBullet } from '../components/strip/LineBullet';
import { Strip } from '../components/strip/Strip';
import { RapidTransitLine } from '../store';
import {
  ShutdownEvent,
  allEvents,
  daysUntil,
  detailsSearch,
  eventEndpoints,
  eventStatus,
  formatRange,
  stripFor,
} from '../utils/events';
import { isCommuterRail, lineDisplayName } from '../utils/lines';

const RAPID_TRANSIT: RapidTransitLine[] = ['red', 'orange', 'blue', 'green'];

interface LineSummary {
  line: RapidTransitLine;
  current?: ShutdownEvent;
}

const summarize = (events: ShutdownEvent[]): LineSummary[] =>
  RAPID_TRANSIT.map((line) => {
    const open = events.filter((e) => e.line === line && eventStatus(e) !== 'completed');
    const active = open.filter((e) => eventStatus(e) === 'active');
    const upcoming = open.filter((e) => eventStatus(e) === 'upcoming');
    return { line, current: active[0] ?? upcoming[0] };
  }).sort((a, b) => urgency(a) - urgency(b));

const urgency = ({ current }: LineSummary) =>
  !current ? Infinity : eventStatus(current) === 'active' ? -1 : daysUntil(current);

type HomeRow =
  | { kind: 'subway'; summary: LineSummary; urgency: number }
  | { kind: 'cr'; urgency: number };

/** Subway lines and Commuter Rail, most urgent first (in effect, then soonest to start). */
const orderedRows = (events: ShutdownEvent[]): HomeRow[] => {
  const nextCr = events.find((e) => isCommuterRail(e.line) && eventStatus(e) !== 'completed');
  const rows: HomeRow[] = [
    ...summarize(events).map(
      (summary): HomeRow => ({
        kind: 'subway',
        summary,
        urgency: urgency(summary),
      })
    ),
    { kind: 'cr', urgency: urgency({ line: 'red', current: nextCr }) },
  ];
  return rows.sort((a, b) => a.urgency - b.urgency);
};

const Title = ({ event }: { event: ShutdownEvent }) => {
  const { from, to } = eventEndpoints(event);
  return (
    <>
      {from} <span className="font-normal text-mute">to</span> {to.join(', ')}
    </>
  );
};

const StatusLine = ({ events }: { events: ShutdownEvent[] }) => {
  const active = events.filter((e) => eventStatus(e) === 'active');
  const next = events.find((e) => eventStatus(e) === 'upcoming');
  const date = dayjs().format('dddd, MMMM D');

  return (
    <section
      aria-label="Today"
      className="mx-auto flex max-w-[1440px] flex-col gap-1 border-b border-rule px-5 py-4 md:flex-row md:items-baseline md:gap-4 md:px-14"
    >
      {active.length ? (
        <p className="text-section font-extrabold">
          {active.length === 1 ? '1 shutdown' : `${active.length} shutdowns`} in effect today
        </p>
      ) : (
        <p className="text-section font-extrabold">No shutdowns today.</p>
      )}
      <p className="text-meta text-mute">
        {date}
        {!active.length &&
          next &&
          ` · the next one starts ${dayjs(next.start_date).format('MMM D')}`}
      </p>
    </section>
  );
};

const EventInfo = ({ event }: { event: ShutdownEvent }) => {
  const status = eventStatus(event);
  return (
    <div className="min-w-0">
      <p className="text-item font-bold">
        {status === 'active' && (
          <span className="mr-2 rounded-full bg-ink px-2 py-0.5 text-caption font-extrabold uppercase tracking-wide text-paper">
            Now
          </span>
        )}
        {formatRange(event)}
      </p>
      {event.reason && <p className="mt-0.5 text-meta text-mute">{event.reason}</p>}
      <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-meta">
        <Link
          to="/$line"
          params={{ line: event.line }}
          search={detailsSearch(event)}
          className="font-bold underline decoration-rule decoration-2 hover:decoration-ink"
        >
          Details
        </Link>
      </p>
    </div>
  );
};

const LineRow = ({ summary }: { summary: LineSummary }) => {
  const { line, current } = summary;
  return (
    <li className="border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-x-8 gap-y-3 px-5 py-5 md:grid-cols-[200px_1fr_300px] md:items-center md:px-14 lg:grid-cols-[230px_1fr_340px]">
        <h2 className="flex items-center gap-2.5 text-lane font-extrabold">
          <LineBullet line={line} />
          <Link to="/$line" params={{ line }} className="hover:underline">
            {lineDisplayName(line)}
          </Link>
        </h2>
        <div aria-hidden>
          <Strip line={line} model={stripFor(line, current)} />
        </div>
        {current ? (
          <EventInfo event={current} />
        ) : (
          <p className="text-meta font-normal text-mute">No shutdowns scheduled.</p>
        )}
      </div>
      {current && (
        <p className="sr-only">
          <Title event={current} />
        </p>
      )}
    </li>
  );
};

const CommuterRailRow = ({ events }: { events: ShutdownEvent[] }) => {
  const shown = events
    .filter((e) => isCommuterRail(e.line) && eventStatus(e) !== 'completed')
    .slice(0, 4);
  return (
    <li className="border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-x-8 gap-y-3 px-5 py-5 md:grid-cols-[200px_1fr] md:px-14 lg:grid-cols-[230px_1fr]">
        <h2 className="flex items-center gap-2.5 text-lane font-extrabold">
          <LineBullet line="commuter-rail" />
          <Link to="/$line" params={{ line: 'commuter-rail' }} className="hover:underline">
            Commuter Rail
          </Link>
        </h2>
        {shown.length ? (
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
            {shown.map((event) => (
              <li key={event.id} className="min-w-0 border-l-2 border-rule pl-3">
                <Link
                  to="/$line"
                  params={{ line: event.line }}
                  search={detailsSearch(event)}
                  className="group block"
                >
                  <span className="block font-bold group-hover:underline">
                    {lineDisplayName(event.line)}
                  </span>
                  <span className="block text-meta">
                    <Title event={event} />
                  </span>
                  <span className="block text-meta text-mute">{formatRange(event)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-meta font-normal text-mute">No shutdowns scheduled.</p>
        )}
      </div>
    </li>
  );
};

const Home = () => {
  const events = allEvents();
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader active="now" />
      <main>
        <StatusLine events={events} />
        <ul aria-label="Shutdowns by line">
          {orderedRows(events).map((row) =>
            row.kind === 'subway' ? (
              <LineRow key={row.summary.line} summary={row.summary} />
            ) : (
              <CommuterRailRow key="cr" events={events} />
            )
          )}
        </ul>
        <div className="mx-auto max-w-[1440px] px-5 pt-6 md:px-14">
          <Link
            to="/$line"
            params={{ line: 'red' }}
            className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-ink px-5 py-2.5 font-bold transition-colors hover:bg-ink hover:text-paper"
          >
            Find your station and see the full timeline
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const Route = createFileRoute('/')({
  component: Home,
});

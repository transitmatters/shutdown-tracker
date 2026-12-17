import classNames from 'classnames';
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import Footer from '../../components/Footer';
import { LineGraph } from '../../components/LineGraph';
import ShutdownDetails from '../../components/Shutdowns/ShutdownDetails';
import { SiteHeader } from '../../components/layout/SiteHeader';
import { EventList } from '../../components/timeline/EventList';
import { StationChoice, StationLookup } from '../../components/timeline/StationLookup';
import { shutdowns } from '../../constants/shutdowns';
import { stations } from '../../constants/stations';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { LineFilter, Store, useStore } from '../../store';
import { eventStatus, eventsFor, lineVar } from '../../utils/events';
import { isCommuterRail, isLine, lineDisplayName } from '../../utils/lines';

interface SearchParams {
  start_station?: string;
  end_station?: string;
  start_date?: string;
  end_date?: string;
  station?: string;
  station_line?: string;
}

const str = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

const LINE_FILTERS: LineFilter[] = ['all', 'red', 'orange', 'blue', 'green', 'commuter-rail'];

const toLineFilter = (value: string): LineFilter | undefined => {
  if (isLine(value)) return value;
  return value === 'all' || value === 'commuter-rail' ? value : undefined;
};

export const Route = createFileRoute('/$line/')({
  component: LinePage,
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    start_station: str(search.start_station),
    end_station: str(search.end_station),
    start_date: str(search.start_date),
    end_date: str(search.end_date),
    station: str(search.station),
    station_line: str(search.station_line),
  }),
  parseParams: (params) => ({ line: toLineFilter(params.line) ?? 'all' }),
  stringifyParams: (params) => ({ line: params.line }),
});

const RANGES: { value: Store['range']; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'All' },
];

const Filters = ({ line }: { line: LineFilter }) => {
  const { range, setRange } = useStore();
  const activeChip = isCommuterRail(line) ? 'commuter-rail' : line;
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Filter by line" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
        <ul className="flex gap-2">
          {LINE_FILTERS.map((filter) => {
            const isActive = filter === activeChip;
            return (
              <li key={filter} className="shrink-0">
                <Link
                  to="/$line"
                  params={{ line: filter }}
                  aria-current={isActive ? 'page' : undefined}
                  className={classNames(
                    'flex items-center gap-2 rounded-full border-[1.5px] px-3.5 py-1.5 text-meta font-bold transition-colors',
                    isActive ? 'border-ink bg-ink text-paper' : 'border-rule hover:border-ink'
                  )}
                >
                  {filter !== 'all' && (
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: lineVar(filter) }}
                    />
                  )}
                  {filter === 'all' ? 'All lines' : lineDisplayName(filter).replace(/ Line$/, '')}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div
        role="group"
        aria-label="Which shutdowns"
        className="flex w-max overflow-hidden rounded-full border-[1.5px] border-ink text-meta font-bold"
      >
        {RANGES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={range === value}
            onClick={() => setRange(value)}
            className={classNames(
              'px-4 py-1.5 transition-colors',
              range === value ? 'bg-ink text-paper' : 'hover:bg-wash'
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

const Timeline = ({ line }: { line: LineFilter }) => {
  const { range } = useStore();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const isDesktop = useBreakpoint('md');

  const stationLine =
    search.station_line && isLine(search.station_line) ? search.station_line : undefined;
  // Ignore a station that isn't on the line (a typo or renamed stop in a shared link)
  const selected: StationChoice | undefined =
    search.station &&
    stationLine &&
    stations[stationLine].stations.some((s) => s.stop_name === search.station)
      ? { line: stationLine, name: search.station }
      : undefined;

  const events = eventsFor(line).filter((event) => {
    const status = eventStatus(event);
    if (range === 'upcoming') return status !== 'completed';
    if (range === 'past') return status === 'completed';
    return true;
  });
  const ordered = range === 'past' ? [...events].reverse() : events;

  return (
    <>
      <StationLookup
        selected={selected}
        onSelect={(choice) =>
          navigate({
            search: (prev) => ({
              ...prev,
              station: choice?.name,
              station_line: choice?.line,
            }),
            replace: true,
          })
        }
      />
      {!selected && (
        <section
          aria-labelledby="all-heading"
          className="mx-auto max-w-[1440px] px-5 pt-8 md:px-14"
        >
          <div className="mb-5 flex flex-col gap-4">
            <h2 id="all-heading" className="text-section font-extrabold">
              {line === 'all' ? 'Every shutdown' : `${lineDisplayName(line)} shutdowns`}
            </h2>
            <Filters line={line} />
          </div>
          {isDesktop && <LineGraph line={line} />}
          <EventList events={ordered} />
        </section>
      )}
    </>
  );
};

function LinePage() {
  const { line } = Route.useParams();
  const search = Route.useSearch();

  const shutdown =
    search.start_date &&
    search.end_date &&
    search.start_station &&
    search.end_station &&
    isLine(line)
      ? shutdowns[line].find(
          (sd) =>
            sd.start_date === search.start_date &&
            sd.stop_date === search.end_date &&
            sd.start_station?.stop_name === search.start_station &&
            sd.end_station?.stop_name === search.end_station
        )
      : undefined;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader active="timeline" />
      <main>
        {shutdown && isLine(line) ? (
          <ShutdownDetails line={line} shutdown={shutdown} />
        ) : (
          <Timeline line={line} />
        )}
      </main>
      <Footer />
    </div>
  );
}

export default LinePage;

import { useState } from 'react';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import Footer from '../../components/Footer';
import { LineGraph } from '../../components/LineGraph';
import ShutdownDetails from '../../components/Shutdowns/ShutdownDetails';
import { SiteHeader } from '../../components/layout/SiteHeader';
import { EventList } from '../../components/timeline/EventList';
import { Filters } from '../../components/timeline/Filters';
import { HowItsCounted, ShutdownDayStats } from '../../components/timeline/ShutdownDayStats';
import { StationChoice, StationLookup } from '../../components/timeline/StationLookup';
import { shutdowns } from '../../constants/shutdowns';
import { stations } from '../../constants/stations';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { LineFilter, useStore } from '../../store';
import { eventStatus, eventsFor } from '../../utils/events';
import { findLineFilter, isLine, isLineFilter, lineDisplayName } from '../../utils/lines';

interface SearchParams {
  start_station?: string;
  end_station?: string;
  start_date?: string;
  end_date?: string;
  station?: string;
  station_line?: string;
}

const str = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

export const Route = createFileRoute('/$line/')({
  component: LinePage,
  // Fix the case of a known line (/Red → /red, keeping any shutdown in the search),
  // and send unknown lines (/mattapan, a typo) to every shutdown
  beforeLoad: ({ params, search }) => {
    if (isLineFilter(params.line)) return;
    const match = findLineFilter(params.line);
    throw redirect(
      match
        ? { to: '/$line', params: { line: match }, search, replace: true }
        : { to: '/$line', params: { line: 'all' }, replace: true }
    );
  },
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    start_station: str(search.start_station),
    end_station: str(search.end_station),
    start_date: str(search.start_date),
    end_date: str(search.end_date),
    station: str(search.station),
    station_line: str(search.station_line),
  }),
});

/** The view switch over the timeline's summary slot, with the counting help on By year. */
const ViewTabs = ({ labels, showHelp }: { labels: string[]; showHelp: boolean }) => (
  <div className="mb-5 flex items-end justify-between gap-3 border-b border-rule">
    <TabList className="flex gap-6">
      {labels.map((label) => (
        <Tab
          key={label}
          className="whitespace-nowrap border-b-[3px] border-transparent pb-2.5 text-item font-bold text-mute transition-colors hover:text-ink data-[selected]:border-ink data-[selected]:text-ink"
        >
          {label}
        </Tab>
      ))}
    </TabList>
    {showHelp && (
      <div className="pb-1.5">
        <HowItsCounted />
      </div>
    )}
  </div>
);

const Timeline = ({ line }: { line: LineFilter }) => {
  const { range } = useStore();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const isDesktop = useBreakpoint('md');
  // 0: Timeline (Gantt), 1: By year
  const [view, setView] = useState(0);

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
          {isDesktop ? (
            <>
              {/* Two summaries share one slot, so the list stays right under the filters */}
              <TabGroup className="mb-2" selectedIndex={view} onChange={setView}>
                <ViewTabs labels={['Timeline', 'By year']} showHelp={view === 1} />
                <TabPanels>
                  <TabPanel>
                    <LineGraph line={line} />
                  </TabPanel>
                  <TabPanel>
                    <ShutdownDayStats line={line} heading={false} />
                  </TabPanel>
                </TabPanels>
              </TabGroup>
              <EventList events={ordered} />
            </>
          ) : (
            // Phones have no chart, so the list and the yearly totals take turns in one slot
            <TabGroup selectedIndex={view} onChange={setView}>
              <ViewTabs labels={['Shutdowns', 'By year']} showHelp={view === 1} />
              <TabPanels>
                <TabPanel>
                  <EventList events={ordered} />
                </TabPanel>
                <TabPanel>
                  <ShutdownDayStats line={line} heading={false} />
                </TabPanel>
              </TabPanels>
            </TabGroup>
          )}
        </section>
      )}
    </>
  );
};

function LinePage() {
  const params = Route.useParams();
  // beforeLoad has already redirected unknown lines
  const line: LineFilter = isLineFilter(params.line) ? params.line : 'all';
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

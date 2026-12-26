import classNames from 'classnames';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { Link } from '@tanstack/react-router';
import { useTripExplorerQueries } from '../../api/traveltimes';
import { QUERIES, QueryNameKeys } from '../../api/types';
import { Lines } from '../../store';
import { capitalize } from '../../styles';
import { Shutdown } from '../../types';
import { getComparisonWindows, getFormattedTimeString } from '../../utils/date';
import { eventStatus, formatRange, relativeLabel } from '../../utils/events';
import { dashboardTripsUrl, isCommuterRail, lineDisplayName } from '../../utils/lines';
import { directionName, findStopsBetween, stopIdsForStations } from '../../utils/stations';
import TravelTimesChart from '../charts/TravelTimesChart';
import { LineBullet } from '../strip/LineBullet';
import { Strip } from '../strip/Strip';
import { VerticalStrip } from '../strip/VerticalStrip';
import CommuterRailDataNotice from './CommuterRailDataNotice';
import { MetricSummary, MetricValue, summarizeMetric } from './metrics';

interface ShutdownDetailsProps {
  line: Lines;
  shutdown: Shutdown;
}

const METRICS: {
  key: QueryNameKeys;
  label: string;
  describe: (from: string, to: string) => string;
}[] = [
  {
    key: QueryNameKeys.traveltimes,
    label: 'Travel time',
    describe: (from, to) => `Median trip from ${from} to ${to}.`,
  },
  {
    key: QueryNameKeys.dwells,
    label: 'Dwells',
    describe: (from) => `Median time trains spend stopped at ${from}.`,
  },
  {
    key: QueryNameKeys.headways,
    label: 'Headways',
    describe: (from) => `Median time between trains at ${from}.`,
  },
];

const STATUS_LABEL = { active: 'In effect', upcoming: 'Upcoming', completed: 'Completed' } as const;

const fmt = (seconds: number) => getFormattedTimeString(seconds);

const ValueText = ({ value }: { value: MetricValue }) => {
  switch (value.kind) {
    case 'value':
      return <>{fmt(value.seconds)}</>;
    case 'loading':
      return <span className="text-lane text-mute">Loading…</span>;
    case 'error':
      return <span className="text-lane text-mute">Couldn't load</span>;
    case 'none':
      return <span className="text-lane text-mute">No data</span>;
    case 'ongoing':
      return <span className="text-lane text-mute">In progress</span>;
    case 'pending':
      return <span className="text-lane text-mute">Pending</span>;
  }
};

const Stat = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="border-b border-rule py-4 first:border-t first:border-t-rule">
    <dt className="text-meta font-bold text-mute">{label}</dt>
    <dd className="mt-1 text-figure font-extrabold tabular-nums">{children}</dd>
  </div>
);

const ChangeText = ({ change }: { change?: number }) => {
  if (change === undefined) return <span className="text-lane text-mute">Needs both periods</span>;
  if (Math.round(change) === 0) return <>No change</>;
  // Shorter is better for all three metrics
  const better = change < 0;
  return (
    <span className={better ? 'text-good' : 'text-bad'}>
      {better ? '−' : '+'}
      {fmt(Math.abs(change))}
      <span className="sr-only">{better ? ' (faster)' : ' (slower)'}</span>
    </span>
  );
};

const Stats = ({
  summary,
  note,
  dashboardUrl,
}: {
  summary: MetricSummary;
  note: string;
  dashboardUrl: string;
}) => (
  <aside>
    <dl>
      <Stat label="14 days before">
        <ValueText value={summary.before} />
      </Stat>
      <Stat label="14 days after">
        <ValueText value={summary.after} />
      </Stat>
      <Stat label="Change">
        <ChangeText change={summary.change} />
      </Stat>
    </dl>
    <p className="mt-4 text-label text-mute">{note}</p>
    <p className="mt-4 text-meta">
      <a
        href={dashboardUrl}
        target="_blank"
        rel="noreferrer"
        className="font-bold text-ink underline decoration-rule decoration-2 hover:decoration-ink"
      >
        See this trip on the data dashboard
      </a>
    </p>
  </aside>
);

const ShutdownDetails = ({ line, shutdown }: ShutdownDetailsProps) => {
  const [isReversed, setIsReversed] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const routeType = isCommuterRail(line) ? 'cr' : 'subway';
  const metrics = METRICS.filter((m) => QUERIES[routeType].includes(m.key));
  const status = eventStatus(shutdown);
  const selectedMetric = metrics[tabIndex] ?? metrics[0];

  const from = isReversed ? shutdown.end_station : shutdown.start_station;
  const to = isReversed ? shutdown.start_station : shutdown.end_station;
  // A shutdown can start and end at one station (e.g. Jackson Sq); it has no direction to pick
  const sameStation = shutdown.start_station.stop_name === shutdown.end_station.stop_name;
  const directions = [
    capitalize(directionName(shutdown.start_station, shutdown.end_station, line)),
    capitalize(directionName(shutdown.end_station, shutdown.start_station, line)),
  ];

  const stops = useMemo(
    () =>
      findStopsBetween(shutdown.start_station?.stop_name, shutdown.end_station?.stop_name, line),
    [line, shutdown]
  );
  const ends = new Set([shutdown.start_station.stop_name, shutdown.end_station.stop_name]);

  const { fromStopIds, toStopIds } = stopIdsForStations(from, to);
  const queryOptions = { stop: fromStopIds, from_stop: fromStopIds, to_stop: toStopIds };
  const windows = getComparisonWindows(shutdown);
  const beforeData = useTripExplorerQueries(
    { ...queryOptions, start_date: windows.before.start, end_date: windows.before.end },
    true,
    routeType
  );
  const afterData = useTripExplorerQueries(
    { ...queryOptions, start_date: windows.after.start, end_date: windows.after.end },
    true,
    routeType
  );

  const windowNote =
    status === 'upcoming'
      ? `"Before" is the last 14 days of service (${dayjs(windows.before.start).format('MMM D')} – ${dayjs(windows.before.end).format('MMM D')}).`
      : `Before: ${dayjs(windows.before.start).format('MMM D')} – ${dayjs(windows.before.end).format('MMM D')}. After: ${dayjs(windows.after.start).format('MMM D')} – ${dayjs(windows.after.end).format('MMM D')}.`;

  return (
    <div className="mx-auto max-w-[1440px]">
      <section className="flex flex-col gap-5 border-b border-rule px-5 py-5 md:flex-row md:items-end md:justify-between md:px-14">
        <div className="min-w-0">
          <Link
            to="/$line"
            params={{ line }}
            className="text-meta font-bold text-mute hover:text-ink"
          >
            ← {lineDisplayName(line)} timeline
          </Link>
          <h2 className="mt-2 flex items-start gap-3 text-title font-extrabold">
            {/* One title line tall (the title's 1.12 line height), so the bullet centres on line one */}
            <span className="flex h-[1.12em] shrink-0 items-center">
              <LineBullet line={line} />
            </span>
            {sameStation ? (
              <span>{shutdown.start_station.stop_name}</span>
            ) : (
              <span>
                {shutdown.start_station.stop_name} <span className="font-normal text-mute">to</span>{' '}
                {shutdown.end_station.stop_name}
              </span>
            )}
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-meta text-mute">
            <span className="rounded-full border-[1.5px] border-ink px-2.5 py-0.5 text-label font-bold text-ink">
              {STATUS_LABEL[status]}
            </span>
            <span className="font-bold text-ink">{formatRange(shutdown, { weekday: true })}</span>
            <span>{relativeLabel(shutdown)}</span>
            {shutdown.alert && (
              <a
                href={shutdown.alert}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-ink underline decoration-rule decoration-2 hover:decoration-ink"
              >
                MBTA notice
              </a>
            )}
          </p>
          {shutdown.reason && <p className="mt-1.5 max-w-[70ch] text-body">{shutdown.reason}</p>}
        </div>
        {!sameStation && (
          <div
            role="group"
            aria-label="Direction of travel"
            className="flex w-max shrink-0 overflow-hidden rounded-full border-[1.5px] border-ink text-meta font-bold"
          >
            {directions.map((name, i) => (
              <button
                key={i === 0 ? 'forward' : 'reverse'}
                type="button"
                aria-pressed={isReversed === (i === 1)}
                onClick={() => setIsReversed(i === 1)}
                className={classNames(
                  'px-4 py-2 transition-colors',
                  isReversed === (i === 1) ? 'bg-ink text-paper' : 'hover:bg-wash'
                )}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </section>

      {routeType === 'cr' && (
        <div className="px-5 pt-5 md:px-14">
          <CommuterRailDataNotice />
        </div>
      )}

      <div className="grid gap-8 px-5 py-6 md:grid-cols-[minmax(0,1fr)_240px] md:px-14 lg:grid-cols-[200px_minmax(0,1fr)_260px] lg:gap-10">
        <div className="hidden lg:block">
          <h3 className="mb-3 text-meta font-bold text-mute">Stations affected</h3>
          <VerticalStrip
            line={line}
            stations={stops}
            emphasized={ends}
            closed={new Set(stops.map((s) => s.stop_name))}
            step={stops.length > 14 ? 30 : 40}
          />
        </div>

        <TabGroup selectedIndex={tabIndex} onChange={setTabIndex} className="min-w-0">
          <div className="mb-5 lg:hidden" aria-hidden>
            <Strip
              line={line}
              model={{ path: stops, gap: { from: 0, to: Math.max(0, stops.length - 1) } }}
            />
          </div>
          <TabList className="flex gap-6 overflow-x-auto border-b border-rule">
            {metrics.map((metric) => (
              <Tab
                key={metric.key}
                className="shrink-0 border-b-[3px] border-transparent pb-3 text-item font-bold text-mute transition-colors hover:text-ink data-[selected]:border-ink data-[selected]:text-ink"
              >
                {metric.label}
              </Tab>
            ))}
          </TabList>
          <TabPanels>
            {metrics.map((metric) => (
              <TabPanel key={metric.key} className="h-[340px] pt-5 md:h-[440px]">
                {beforeData[metric.key].isError &&
                (status === 'upcoming' || afterData[metric.key].isError) ? (
                  <div className="flex h-full flex-col items-start justify-center gap-3 rounded-lg border border-rule bg-wash px-6">
                    <p className="text-lane font-extrabold">
                      Couldn't load {metric.label.toLowerCase()} data.
                    </p>
                    <p className="max-w-[52ch] text-meta text-mute">
                      The TransitMatters data service didn't respond. Check your connection and try
                      again.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        beforeData[metric.key].refetch();
                        afterData[metric.key].refetch();
                      }}
                      className="rounded-full border-[1.5px] border-ink px-4 py-2 text-meta font-bold transition-colors hover:bg-ink hover:text-paper"
                    >
                      Try again
                    </button>
                  </div>
                ) : (
                  <TravelTimesChart
                    before={beforeData[metric.key]}
                    after={afterData[metric.key]}
                    line={line}
                    shutdown={shutdown}
                  />
                )}
              </TabPanel>
            ))}
          </TabPanels>
        </TabGroup>
        {selectedMetric && (
          <Stats
            summary={summarizeMetric(
              shutdown,
              beforeData[selectedMetric.key],
              afterData[selectedMetric.key]
            )}
            note={`${sameStation ? `Measured at ${from.stop_name}.` : selectedMetric.describe(from.stop_name, to.stop_name)} ${windowNote}`}
            dashboardUrl={dashboardTripsUrl({
              line,
              fromStopId: fromStopIds?.[0],
              toStopId: toStopIds?.[0],
              startDate: windows.before.start,
              endDate: windows.after.end,
            })}
          />
        )}
      </div>
    </div>
  );
};

export default ShutdownDetails;

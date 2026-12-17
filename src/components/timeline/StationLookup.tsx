import classNames from 'classnames';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions } from '@headlessui/react';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Link } from '@tanstack/react-router';
import { stations } from '../../constants/stations';
import { CR_LINES, LINES, Lines } from '../../store';
import { Station } from '../../types';
import {
  ShutdownEvent,
  allEvents,
  branchPath,
  detailsSearch,
  eventEndpoints,
  eventStatus,
  eventStopNames,
  formatRange,
  lineVar,
  relativeLabel,
} from '../../utils/events';
import { lineDisplayName } from '../../utils/lines';
import { LineBullet } from '../strip/LineBullet';
import { VerticalStrip } from '../strip/VerticalStrip';

export interface StationChoice {
  line: Lines;
  name: string;
}

const OPTIONS: StationChoice[] = [...Object.values(LINES), ...CR_LINES].flatMap((line) =>
  [...new Set(stations[line].stations.map((s) => s.stop_name))].map((name) => ({ line, name }))
);

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

const search = (query: string): StationChoice[] => {
  const q = normalize(query);
  if (!q) return [];
  const starts = OPTIONS.filter((o) => normalize(o.name).startsWith(q));
  const contains = OPTIONS.filter((o) => !starts.includes(o) && normalize(o.name).includes(q));
  return [...starts, ...contains].slice(0, 12);
};

const sameChoice = (a: StationChoice | null, b: StationChoice | null) =>
  a?.line === b?.line && a?.name === b?.name;

interface StationLookupProps {
  selected?: StationChoice;
  onSelect: (choice: StationChoice | null) => void;
}

export const StationLookup = ({ selected, onSelect }: StationLookupProps) => {
  const [query, setQuery] = useState('');
  const results = useMemo(() => search(query), [query]);
  const events = useMemo(() => (selected ? eventsAtStation(selected) : undefined), [selected]);

  return (
    <section aria-labelledby="station-heading" className="border-b border-rule">
      <div className="mx-auto max-w-[1440px] px-5 py-6 md:px-14">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
          <h2 id="station-heading" className="text-section font-extrabold">
            Your station
          </h2>
          <Combobox
            value={selected ?? null}
            by={sameChoice}
            onChange={(choice) => {
              onSelect(choice);
              setQuery('');
            }}
          >
            <div className="relative w-full md:w-[420px]">
              <div
                className={classNames(
                  'flex items-center gap-2.5 rounded-[10px] border-2 border-ink bg-paper px-3.5',
                  'focus-within:shadow-[0_0_0_4px_var(--rule)]'
                )}
              >
                <MagnifyingGlassIcon className="h-5 w-5 shrink-0" strokeWidth={2.2} />
                {selected && !query && <LineBullet line={selected.line} size="sm" />}
                <ComboboxInput
                  aria-label="Station name"
                  placeholder="Start typing, e.g. Kendall"
                  className="h-12 w-full bg-transparent text-item placeholder:text-mute focus:outline-none"
                  displayValue={(choice: StationChoice | null) => choice?.name ?? ''}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {selected && (
                  <button
                    type="button"
                    onClick={() => onSelect(null)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute hover:bg-wash hover:text-ink"
                  >
                    <XMarkIcon className="h-5 w-5" strokeWidth={2} />
                    <span className="sr-only">Clear station</span>
                  </button>
                )}
              </div>
              <ComboboxOptions
                anchor="bottom start"
                className="z-30 mt-1.5 max-h-80 w-[var(--input-width)] overflow-y-auto rounded-[10px] border-[1.5px] border-ink bg-paper py-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.15)] empty:invisible"
              >
                {query && results.length === 0 && (
                  <p className="px-4 py-2.5 text-meta text-mute">No station matches “{query}”.</p>
                )}
                {results.map((choice) => (
                  <ComboboxOption
                    key={`${choice.line}:${choice.name}`}
                    value={choice}
                    className="flex cursor-pointer items-center gap-3 px-4 py-2.5 data-[focus]:bg-wash"
                  >
                    <LineBullet line={choice.line} size="sm" />
                    <span className="font-bold">{choice.name}</span>
                    <span className="ml-auto text-meta text-mute">
                      {lineDisplayName(choice.line)}
                    </span>
                  </ComboboxOption>
                ))}
              </ComboboxOptions>
            </div>
          </Combobox>
        </div>
        {selected && events && (
          <StationResults choice={selected} events={events} onClear={() => onSelect(null)} />
        )}
      </div>
    </section>
  );
};

const eventsAtStation = ({ line, name }: StationChoice) =>
  allEvents().filter((event) => event.line === line && eventStopNames(event).has(name));

const closedCount = (path: Station[], closed: Set<string>) =>
  path.filter((s) => closed.has(s.stop_name)).length;

/** The slice of the line around your station and the shutdowns that reach it. */
const stripWindow = (path: Station[], keep: Set<string>) => {
  const indexes = path.flatMap((s, i) => (keep.has(s.stop_name) ? [i] : []));
  if (!indexes.length) return { before: 0, stations: path, after: 0, path };
  const lo = Math.max(0, Math.min(...indexes) - 2);
  const hi = Math.min(path.length - 1, Math.max(...indexes) + 2);
  return { before: lo, stations: path.slice(lo, hi + 1), after: path.length - 1 - hi, path };
};

interface StationResultsProps {
  choice: StationChoice;
  events: ShutdownEvent[];
  onClear: () => void;
}

const StationResults = ({ choice, events, onClear }: StationResultsProps) => {
  const station = stations[choice.line].stations.find((s) => s.stop_name === choice.name);
  const ahead = events.filter((e) => eventStatus(e) !== 'completed');
  const earlier = events
    .filter((e) => eventStatus(e) === 'completed')
    .slice(-3)
    .reverse();
  const closed = new Set(ahead.flatMap((e) => [...eventStopNames(e)]));
  // A trunk station sits on several branches; draw the one that shows the most closed stops
  const path = (station?.branches?.length ? station.branches : [null])
    .map((branch) => branchPath(choice.line, branch))
    .reduce((best, candidate) =>
      closedCount(candidate, closed) > closedCount(best, closed) ? candidate : best
    );
  const view = stripWindow(path, new Set([choice.name, ...closed]));

  return (
    <>
      <div className="mt-7 grid gap-10 md:grid-cols-[240px_1fr] md:gap-12">
        <div className="order-2 md:order-none">
          <h4 className="mb-2 text-meta font-bold text-mute md:sr-only">On the line</h4>
          {view.before > 0 && (
            <p className="mb-1 pl-9 text-caption text-mute">
              {view.before} more {view.before === 1 ? 'stop' : 'stops'} to {view.path[0]?.stop_name}
            </p>
          )}
          <VerticalStrip
            line={choice.line}
            stations={view.stations}
            emphasized={new Set([choice.name])}
            closed={closed}
          />
          {view.after > 0 && (
            <p className="mt-1 pl-9 text-caption text-mute">
              {view.after} more {view.after === 1 ? 'stop' : 'stops'} to{' '}
              {view.path[view.path.length - 1]?.stop_name}
            </p>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="flex items-center gap-2.5 border-b border-rule pb-3 text-section font-extrabold">
            <LineBullet line={choice.line} size="sm" />
            {choice.name}
            <span className="font-normal text-mute">· {lineDisplayName(choice.line)}</span>
          </h3>
          {ahead.length ? (
            <ul>
              {ahead.map((event) => (
                <StationEventRow key={event.id} event={event} />
              ))}
            </ul>
          ) : (
            <p className="border-b border-rule py-5 text-body">
              Nothing scheduled. We'll add new shutdowns here as the MBTA announces them.
            </p>
          )}
          <MonthRibbon line={choice.line} events={ahead} />
          {earlier.length > 0 && (
            <>
              <h4 className="mt-8 text-meta font-bold text-mute">Earlier at this station</h4>
              <ul className="mt-1">
                {earlier.map((event) => (
                  <StationEventRow key={event.id} event={event} />
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="mt-8 rounded-full border-[1.5px] border-ink px-5 py-2.5 text-meta font-bold transition-colors hover:bg-ink hover:text-paper"
      >
        Show every shutdown
      </button>
    </>
  );
};

const StationEventRow = ({ event }: { event: ShutdownEvent }) => {
  const { from, to } = eventEndpoints(event);
  const status = eventStatus(event);
  return (
    <li className="border-b border-rule">
      <Link
        to="/$line"
        params={{ line: event.line }}
        search={detailsSearch(event)}
        className="group grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[190px_1fr_auto] sm:items-center"
      >
        <span className={classNames('text-item font-bold', status === 'completed' && 'text-mute')}>
          {formatRange(event)}
          <span className="block text-meta font-normal text-mute">
            {dayjs(event.start_date).format('dddd')}
          </span>
        </span>
        <span className="min-w-0">
          <span className="block text-item font-bold group-hover:underline">
            {from} to {to.join(', ')}
          </span>
          {event.reason && <span className="block text-meta text-mute">{event.reason}</span>}
        </span>
        <span
          className={classNames(
            'text-meta font-bold tabular-nums sm:text-right',
            status === 'completed' && 'font-normal text-mute'
          )}
        >
          {relativeLabel(event)}
        </span>
      </Link>
    </li>
  );
};

/** The next twelve months, filled where a shutdown closes the station. */
const MonthRibbon = ({ line, events }: { line: Lines; events: ShutdownEvent[] }) => {
  const months = Array.from({ length: 12 }, (_, i) => dayjs().startOf('month').add(i, 'month'));
  const hit = (month: dayjs.Dayjs) =>
    events.some(
      (e) =>
        !dayjs(e.start_date).isAfter(month.endOf('month')) && !dayjs(e.stop_date).isBefore(month)
    );
  return (
    <figure className="mt-7">
      <figcaption className="mb-2.5 text-meta font-bold">The next 12 months</figcaption>
      <ol className="grid grid-cols-12 gap-1">
        {months.map((month) => (
          <li key={month.format('YYYY-MM')} className="min-w-0">
            <span
              className="block h-8 rounded-[5px] bg-wash"
              style={hit(month) ? { backgroundColor: lineVar(line) } : undefined}
            />
            <span className="mt-1.5 block text-center text-caption text-mute">
              {month.format('MMM')}
            </span>
            <span className="sr-only">
              {month.format('MMMM YYYY')}: {hit(month) ? 'shutdown' : 'no shutdown'}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
};

import dayjs from 'dayjs';
import { shutdowns } from '../constants/shutdowns';
import { stations } from '../constants/stations';
import { CR_LINES, LINES, LineFilter, Lines, RapidTransitLine } from '../store';
import { Shutdown, Station } from '../types';
import { isCommuterRail, matchesLineFilter } from './lines';
import { findStopsBetween } from './stations';

export type EventStatus = 'active' | 'upcoming' | 'completed';

/**
 * One shutdown as a rider experiences it: every segment of a line closed over the same dates.
 * The Green Line's central-tunnel closures, for example, list one segment per branch.
 */
export interface ShutdownEvent {
  id: string;
  line: Lines;
  start_date: string;
  stop_date: string;
  segments: Shutdown[];
  /** The segment drawn on the strip and used for the details link. */
  primary: Shutdown;
  reason?: string;
  alert?: string;
}

const today = () => dayjs().startOf('day');

export const eventStatus = (
  event: Pick<ShutdownEvent, 'start_date' | 'stop_date'>
): EventStatus => {
  const now = today();
  if (dayjs(event.start_date).isAfter(now, 'day')) return 'upcoming';
  if (dayjs(event.stop_date).isBefore(now, 'day')) return 'completed';
  return 'active';
};

const sharedBranches = (a: Station | undefined, b: Station | undefined) =>
  (a?.branches ?? []).filter((branch) => (b?.branches ?? []).includes(branch));

const pickPrimary = (segments: [Shutdown, ...Shutdown[]]): Shutdown =>
  segments.find((sd) => sharedBranches(sd.start_station, sd.end_station).length > 0) ?? segments[0];

const allLines = (): Lines[] => [...Object.values(LINES), ...CR_LINES];

let cachedEvents: ShutdownEvent[] | undefined;

/** Every shutdown, grouped into events and sorted by start date. */
export const allEvents = (): ShutdownEvent[] => {
  if (cachedEvents) return cachedEvents;
  const events: ShutdownEvent[] = [];
  allLines().forEach((line) => {
    const groups = new Map<string, Shutdown[]>();
    (shutdowns[line] ?? []).forEach((sd) => {
      const key = `${sd.start_date}|${sd.stop_date}`;
      groups.set(key, [...(groups.get(key) ?? []), sd]);
    });
    groups.forEach((group, key) => {
      const [first, ...rest] = group;
      if (!first) return;
      const primary = pickPrimary([first, ...rest]);
      events.push({
        id: `${line}|${key}`,
        line,
        start_date: first.start_date,
        stop_date: first.stop_date,
        segments: group,
        primary,
        reason: group.find((sd) => sd.reason)?.reason,
        alert: group.find((sd) => sd.alert)?.alert,
      });
    });
  });
  cachedEvents = events.sort(
    (a, b) => a.start_date.localeCompare(b.start_date) || a.line.localeCompare(b.line)
  );
  return cachedEvents;
};

export const eventsFor = (filter: LineFilter) =>
  allEvents().filter((event) => matchesLineFilter(event.line, filter));

/** Start and end station names, with every end listed when segments fan out to branches. */
export const eventEndpoints = (event: ShutdownEvent): { from: string; to: string[] } => {
  const from = event.primary.start_station?.stop_name ?? '';
  const sameStart = event.segments.every((sd) => sd.start_station?.stop_name === from);
  if (!sameStart) {
    return { from, to: [event.primary.end_station?.stop_name ?? ''] };
  }
  const ends = event.segments.map((sd) => sd.end_station?.stop_name ?? '');
  const primaryEnd = event.primary.end_station?.stop_name ?? '';
  return { from, to: [primaryEnd, ...new Set(ends.filter((end) => end !== primaryEnd))] };
};

/** The stations an event closes, across every segment. */
export const eventStopNames = (event: ShutdownEvent): Set<string> =>
  new Set(
    event.segments.flatMap((sd) =>
      findStopsBetween(sd.start_station?.stop_name, sd.end_station?.stop_name, event.line).map(
        (station) => station.stop_name
      )
    )
  );

/** Search params that open an event's details page. */
export const detailsSearch = (event: ShutdownEvent) => ({
  start_date: event.start_date,
  end_date: event.stop_date,
  start_station: event.primary.start_station?.stop_name,
  end_station: event.primary.end_station?.stop_name,
});

const daysWord = (n: number) => (n === 1 ? '1 day' : `${n} days`);

/** "in 24 days", "until Jan 10", "24 days ago" */
export const relativeLabel = (event: Pick<ShutdownEvent, 'start_date' | 'stop_date'>): string => {
  const status = eventStatus(event);
  if (status === 'upcoming') {
    const days = dayjs(event.start_date).diff(today(), 'day');
    return days === 1 ? 'tomorrow' : `in ${daysWord(days)}`;
  }
  if (status === 'active') {
    return dayjs(event.stop_date).isSame(today(), 'day')
      ? 'ends today'
      : `until ${dayjs(event.stop_date).format('MMM D')}`;
  }
  const days = today().diff(dayjs(event.stop_date), 'day');
  return days === 1 ? 'yesterday' : `${daysWord(days)} ago`;
};

export const daysUntil = (event: ShutdownEvent) => dayjs(event.start_date).diff(today(), 'day');

const showYear = (date: dayjs.Dayjs) => Math.abs(date.diff(today(), 'day')) > 300;

/**
 * "Sat Jan 9 – Sun Jan 10", "Jan 9 – Jan 10", "Sat Mar 19". Adds the year when the dates are
 * far from today, unless `year: false` (e.g. under a month heading that already shows it).
 */
export const formatRange = (
  event: Pick<ShutdownEvent, 'start_date' | 'stop_date'>,
  { weekday = false, year: withYear = true }: { weekday?: boolean; year?: boolean } = {}
): string => {
  const start = dayjs(event.start_date);
  const stop = dayjs(event.stop_date);
  const fmt = (date: dayjs.Dayjs) => date.format(weekday ? 'ddd MMM D' : 'MMM D');
  const year = withYear && showYear(stop) ? `, ${stop.format('YYYY')}` : '';
  if (start.isSame(stop, 'day')) return `${fmt(start)}${year}`;
  return `${fmt(start)} – ${fmt(stop)}${year}`;
};

export const durationLabel = (event: ShutdownEvent) =>
  daysWord(dayjs(event.stop_date).diff(dayjs(event.start_date), 'day') + 1);

// Strip geometry ---------------------------------------------------------------------------

export const branchPath = (line: Lines, branch: string | null): Station[] =>
  stations[line].stations
    .filter((station) => !branch || !station.branches || station.branches.includes(branch))
    .sort((a, b) => a.order - b.order);

export interface StripModel {
  path: Station[];
  /** Indexes into `path` of the closed span, in path order. */
  gap?: { from: number; to: number };
}

/** The strip a line is drawn as, with an event's closed span marked when one is given. */
export const stripFor = (line: Lines, event?: ShutdownEvent): StripModel => {
  const start = event?.primary.start_station;
  const end = event?.primary.end_station;
  const defaultBranch = stations[line].stations.find((s) => s.branches?.length)?.branches?.[0];
  const branch = sharedBranches(start, end)[0] ?? start?.branches?.[0] ?? defaultBranch ?? null;
  let path = branchPath(line, branch);
  if (!event || !start || !end) return { path };

  let a = path.findIndex((s) => s.stop_name === start.stop_name);
  let b = path.findIndex((s) => s.stop_name === end.stop_name);
  if (a === -1 || b === -1) {
    path = findStopsBetween(start.stop_name, end.stop_name, line).sort((x, y) => x.order - y.order);
    a = 0;
    b = path.length - 1;
  }
  return { path, gap: { from: Math.min(a, b), to: Math.max(a, b) } };
};

// Line identity ----------------------------------------------------------------------------

export type LineKey = RapidTransitLine | 'cr';

export const lineKey = (line: Lines | 'commuter-rail'): LineKey =>
  line === 'commuter-rail' || isCommuterRail(line) ? 'cr' : line;

/** CSS color for a line's strokes and bullets; adapts to dark mode. */
export const lineVar = (line: Lines | 'commuter-rail') => `var(--line-${lineKey(line)})`;

export const LINE_CODES: Record<LineKey, string> = {
  red: 'RL',
  orange: 'OL',
  blue: 'BL',
  green: 'GL',
  cr: 'CR',
};

// Shutdown day counts ------------------------------------------------------------------------

export interface DayCounts {
  weekday: number;
  weekend: number;
}

export interface DayStatsRow {
  /** A line, or every Commuter Rail route together. */
  line: Lines | 'commuter-rail';
  byYear: Map<number, DayCounts>;
}

const RAPID_TRANSIT_ROWS: Lines[] = ['red', 'orange', 'blue', 'green'];

const rowLines = (row: Lines | 'commuter-rail'): Lines[] =>
  row === 'commuter-rail' ? [...CR_LINES] : [row];

/**
 * Shutdowns by year: weekdays closed (in days) and weekends closed (whole weekends).
 * A weekend is one Saturday–Sunday, counted once if either day is closed and filed under its
 * Saturday's year. A Friday belongs to the weekend only when a shutdown starts that day and runs
 * into Saturday (Fri→Sat→Sun is 1 weekend); any other closed Friday is a weekday. A day counts
 * once per row however many segments close it, and partial-day closures count as full days.
 */
export const shutdownDaysByYear = (filter: LineFilter): DayStatsRow[] => {
  const rows: (Lines | 'commuter-rail')[] =
    filter === 'all'
      ? [...RAPID_TRANSIT_ROWS, 'commuter-rail']
      : filter === 'commuter-rail'
        ? CR_LINES.filter((line) => (shutdowns[line] ?? []).length > 0)
        : [filter];

  return rows.map((row) => {
    const days = new Set<string>();
    // Days some shutdown closes as an ordinary day, not as a Friday leading into its weekend
    const ordinaryDays = new Set<string>();
    rowLines(row).forEach((line) =>
      (shutdowns[line] ?? []).forEach((sd) => {
        const start = dayjs(sd.start_date);
        const stop = dayjs(sd.stop_date);
        const opensWeekend = start.day() === 5 && stop.isAfter(start, 'day');
        for (let d = start; !d.isAfter(stop, 'day'); d = d.add(1, 'day')) {
          const day = d.format('YYYY-MM-DD');
          days.add(day);
          if (!(opensWeekend && d.isSame(start, 'day'))) ordinaryDays.add(day);
        }
      })
    );
    const byYear = new Map<number, DayCounts>();
    const countFor = (year: number) => {
      const counts = byYear.get(year) ?? { weekday: 0, weekend: 0 };
      byYear.set(year, counts);
      return counts;
    };
    const weekends = new Set<string>();
    days.forEach((day) => {
      const date = dayjs(day);
      const dow = date.day();
      if (dow === 6 || dow === 0) {
        // Key each weekend by its Saturday so Sat and Sun count once together
        weekends.add((dow === 6 ? date : date.subtract(1, 'day')).format('YYYY-MM-DD'));
      } else if (ordinaryDays.has(day)) {
        countFor(date.year()).weekday += 1;
      }
    });
    weekends.forEach((saturday) => {
      countFor(dayjs(saturday).year()).weekend += 1;
    });
    return { line: row, byYear };
  });
};

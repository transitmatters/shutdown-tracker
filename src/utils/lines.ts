import dayjs from 'dayjs';
import { CR_LINES, CommuterRailLine, LINES, LineFilter, Lines } from '../store';
import { capitalize } from '../styles';

const COMMUTER_RAIL_LINE_NAMES: { [line in CommuterRailLine]: string } = {
  'CR-Fairmount': 'Fairmount Line',
  'CR-Fitchburg': 'Fitchburg Line',
  'CR-Franklin': 'Franklin Line',
  'CR-Greenbush': 'Greenbush Line',
  'CR-Haverhill': 'Haverhill Line',
  'CR-Kingston': 'Kingston/Plymouth Line',
  'CR-Lowell': 'Lowell Line',
  'CR-Middleborough': 'Middleborough Line',
  'CR-Needham': 'Needham Line',
  'CR-NewBedford': 'Fall River/New Bedford Line',
  'CR-Newburyport': 'Newburyport/Rockport Line',
  'CR-Providence': 'Providence/Stoughton Line',
  'CR-Worcester': 'Worcester Line',
};

export const isCommuterRail = (line: string): line is CommuterRailLine =>
  (CR_LINES as readonly string[]).includes(line);

export const isLine = (line: string): line is Lines =>
  (Object.values(LINES) as string[]).includes(line) || isCommuterRail(line);

export const isLineFilter = (line: string): line is LineFilter =>
  line === 'all' || line === 'commuter-rail' || isLine(line);

const LINE_FILTERS: LineFilter[] = ['all', 'commuter-rail', ...Object.values(LINES), ...CR_LINES];

/** The line filter that matches regardless of case, e.g. `Red` → `red`, `cr-worcester` → `CR-Worcester`. */
export const findLineFilter = (line: string): LineFilter | undefined =>
  LINE_FILTERS.find((filter) => filter.toLowerCase() === line.toLowerCase());

export const matchesLineFilter = (line: string, filter: LineFilter) =>
  filter === 'all' || line === filter || (filter === 'commuter-rail' && isCommuterRail(line));

// The picker groups every commuter rail route under one filter
export const lineFilterFor = (line: LineFilter): LineFilter =>
  isCommuterRail(line) ? 'commuter-rail' : line;

export const lineDisplayName = (line: LineFilter) => {
  if (line === 'all') return 'All lines';
  if (line === 'commuter-rail') return 'Commuter Rail';
  if (isCommuterRail(line)) return COMMUTER_RAIL_LINE_NAMES[line];
  return `${capitalize(line)} Line`;
};

const DASHBOARD_BASE_URL = 'https://dashboard.transitmatters.org';

interface DashboardLinkOptions {
  line: Lines;
  fromStopId?: string;
  toStopId?: string;
  startDate: string;
  endDate: string;
}

// Link to the data dashboard's multi-day trip page for the same trip and dates. The dashboard
// picks the station and direction from the stop ids, so one stop id per end is enough.
export const dashboardTripsUrl = ({
  line,
  fromStopId,
  toStopId,
  startDate,
  endDate,
}: DashboardLinkOptions) => {
  const linePath = isCommuterRail(line) ? 'commuter-rail' : line;
  const params = new URLSearchParams();
  if (isCommuterRail(line)) params.set('crRoute', line);
  if (fromStopId) params.set('from', fromStopId);
  if (toStopId) params.set('to', toStopId);
  params.set('startDate', startDate);
  // The dashboard only has data through yesterday
  const yesterday = dayjs().subtract(1, 'day');
  params.set(
    'endDate',
    dayjs(endDate).isAfter(yesterday, 'day') ? yesterday.format('YYYY-MM-DD') : endDate
  );
  return `${DASHBOARD_BASE_URL}/${linePath}/trips/multi?${params.toString()}`;
};

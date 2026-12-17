import { abbreviateStationName } from '../constants/stations';
import { Lines } from '../store';
import { ShutdownEvent, branchPath } from './events';
import { findStopsBetween } from './stations';

/** Lines whose strip forks. The rest are a single run of track (see Strip). */
export type BranchedLine = 'green' | 'red';

export const isBranched = (line: Lines): line is BranchedLine => line === 'green' || line === 'red';

/** One run of track between two junctions (or a junction and a terminal). */
interface Track {
  /** The branch in stations.json that `from` and `to` are looked up on. */
  branch: string;
  from?: string;
  to?: string;
  /** Where the run starts and ends, as fractions of the diagram's width. */
  x: [number, number];
  /** Rows below the trunk (negative is above). Kept even on both sides, so the trunk is centred. */
  row: number;
  /** The end that meets the trunk, for a run that leaves or joins it on a diagonal. */
  join?: 'start' | 'end';
  /** Branch letter shown at the right-hand terminal. */
  badge?: string;
  /** Branch letter shown at the left-hand terminal. */
  startBadge?: string;
}

interface Layout {
  tracks: Track[];
  rows: { min: number; max: number };
}

const JFK = 'JFK/UMass (Ashmont)';
const JFK_BRAINTREE = 'JFK/UMass (Braintree)';

// Schematic, like a transit map: junctions sit where they read well, stops are even between them
const LAYOUTS: Record<BranchedLine, Layout> = {
  green: {
    rows: { min: -1.5, max: 1.5 },
    tracks: [
      { branch: 'E', to: 'Lechmere', x: [0, 0.12], row: 0, startBadge: 'E' },
      { branch: 'D', to: 'Lechmere', x: [0, 0.12], row: 1, join: 'end', startBadge: 'D' },
      { branch: 'E', from: 'Lechmere', to: 'North Station', x: [0.12, 0.2], row: 0 },
      { branch: 'E', from: 'North Station', to: 'Copley', x: [0.2, 0.38], row: 0 },
      { branch: 'D', from: 'Copley', to: 'Kenmore', x: [0.38, 0.5], row: 0 },
      { branch: 'B', from: 'Kenmore', x: [0.5, 1], row: -1.5, join: 'start', badge: 'B' },
      { branch: 'C', from: 'Kenmore', x: [0.5, 1], row: -0.5, join: 'start', badge: 'C' },
      { branch: 'D', from: 'Kenmore', x: [0.5, 1], row: 0.5, join: 'start', badge: 'D' },
      { branch: 'E', from: 'Copley', x: [0.38, 1], row: 1.5, join: 'start', badge: 'E' },
    ],
  },
  red: {
    rows: { min: -0.5, max: 0.5 },
    tracks: [
      { branch: 'A', to: JFK, x: [0, 0.6], row: 0 },
      { branch: 'A', from: JFK, x: [0.6, 1], row: -0.5, join: 'start' },
      { branch: 'B', from: JFK_BRAINTREE, x: [0.6, 1], row: 0.5, join: 'start' },
    ],
  },
};

interface Point {
  x: number;
  y: number;
}

export interface StripLabel {
  text: string;
  /** Centre of the text. */
  x: number;
  y: number;
  strong: boolean;
  /** The span the text must stay within. */
  min: number;
  max: number;
}

export interface BranchDiagram {
  height: number;
  open: string[];
  closed: { d: string; pitch: number }[];
  terminals: Point[];
  rings: Point[];
  badges: (Point & { letter: string })[];
  labels: StripLabel[];
}

const ROW = 28;
const MARGIN = 28;
const INSET = 9;
const BADGE_SPACE = 34;
const DOT_PITCH = 12;
const MAX_NUDGE = 28;
const LABEL_GAP = 10;

// JFK/UMass is listed once per branch; on the diagram it's one station
const stopKey = (name: string) => (name === JFK_BRAINTREE ? JFK : name);
const edgeKey = (a: string, b: string) => [stopKey(a), stopKey(b)].sort().join('|');

const measurer = document.createElement('canvas').getContext('2d');

/** Rendered width of a label, in the label role (strong) or the caption role. */
const textWidth = (text: string, strong: boolean) => {
  if (!measurer) return text.length * (strong ? 7.4 : 6.2);
  measurer.font = `${strong ? '700 13px' : '400 12px'} "Schibsted Grotesk", "Schibsted Fallback", sans-serif`;
  return measurer.measureText(text).width;
};

const trackStops = (line: BranchedLine, { branch, from, to }: Track): string[] => {
  const names = branchPath(line, branch).map((station) => station.stop_name);
  const start = from ? names.indexOf(from) : 0;
  const end = to ? names.indexOf(to) : names.length - 1;
  return names.slice(start, end + 1).map(stopKey);
};

/** Every pair of neighbouring stops an event closes the track between, across all its segments. */
const closedEdges = (event: ShutdownEvent | undefined): Set<string> => {
  const edges = new Set<string>();
  event?.segments.forEach((segment) => {
    const stops = findStopsBetween(
      segment.start_station?.stop_name,
      segment.end_station?.stop_name,
      event.line
    );
    stops.slice(1).forEach((stop, i) => {
      const previous = stops[i];
      if (previous) edges.add(edgeKey(previous.stop_name, stop.stop_name));
    });
  });
  return edges;
};

const clampLabel = (label: StripLabel): StripLabel => {
  const half = textWidth(label.text, label.strong) / 2;
  return { ...label, x: Math.max(Math.min(label.x, label.max - half), label.min + half) };
};

/** Nudge labels on one row apart, or merge them as "A – B" when they're too close to nudge. */
const spaceLabels = (labels: StripLabel[]): StripLabel[] =>
  labels
    .map(clampLabel)
    .sort((a, b) => a.x - b.x)
    .reduce<StripLabel[]>((placed, label) => {
      const previous = placed[placed.length - 1];
      if (!previous) return [label];
      const apart = (textWidth(previous.text, true) + textWidth(label.text, true)) / 2 + LABEL_GAP;
      const overlap = apart - (label.x - previous.x);
      if (overlap <= 0) return [...placed, label];
      const rest = placed.slice(0, -1);
      if (overlap <= MAX_NUDGE && !rest.length) {
        // Slide the first label left, then the second right by whatever the edge didn't allow
        const first = clampLabel({ ...previous, x: previous.x - overlap });
        const second = clampLabel({ ...label, x: Math.max(label.x, first.x + apart) });
        if (second.x - first.x >= apart - 0.5) return [first, second];
      }
      return [
        ...rest,
        clampLabel({
          ...previous,
          text: `${previous.text} – ${label.text}`,
          x: (previous.x + label.x) / 2,
          min: Math.min(previous.min, label.min),
          max: Math.max(previous.max, label.max),
        }),
      ];
    }, []);

/** A branched line laid out at a pixel width, with everything an event closes marked. */
export const branchDiagram = (
  line: BranchedLine,
  event: ShutdownEvent | undefined,
  width: number
): BranchDiagram => {
  const { tracks, rows } = LAYOUTS[line];
  const left = tracks.some((track) => track.startBadge) ? BADGE_SPACE : INSET;
  const right = width - (tracks.some((track) => track.badge) ? BADGE_SPACE : INSET);
  const trunkY = MARGIN - rows.min * ROW;
  const height = trunkY + rows.max * ROW + MARGIN;
  const bottomLabelY = height - 4;

  const edges = closedEdges(event);
  // How many of each stop's edges are open, and how many it has
  const degree = new Map<string, { open: number; all: number }>();
  tracks.forEach((track) => {
    const stops = trackStops(line, track);
    stops.slice(1).forEach((stop, i) => {
      const previous = stops[i] ?? stop;
      const open = edges.has(edgeKey(previous, stop)) ? 0 : 1;
      [previous, stop].forEach((name) => {
        const count = degree.get(name) ?? { open: 0, all: 0 };
        degree.set(name, { open: count.open + open, all: count.all + 1 });
      });
    });
  });
  // Ring only the edges of the closure: a segment's end with closed track all around it isn't one
  const ends = new Set(
    (event?.segments ?? [])
      .flatMap((segment) => [segment.start_station, segment.end_station])
      .map((station) => stopKey(station?.stop_name ?? ''))
      .filter((stop) => {
        const count = degree.get(stop);
        return count && (count.open > 0 || count.all === 1);
      })
  );

  const diagram: BranchDiagram = {
    height,
    open: [],
    closed: [],
    terminals: [],
    rings: [],
    badges: [],
    labels: [],
  };
  const placed = new Set<string>();
  const labelRows = new Map<number, StripLabel[]>();
  const addLabel = (label: StripLabel) =>
    labelRows.set(label.y, [...(labelRows.get(label.y) ?? []), label]);
  const quietTerminals: { text: string; x: number; row: number }[] = [];

  tracks.forEach((track) => {
    const stops = trackStops(line, track);
    const x0 = left + (right - left) * track.x[0];
    const x1 = left + (right - left) * track.x[1];
    const drop = track.row * ROW;
    const stopX = (i: number) => x0 + ((x1 - x0) * i) / Math.max(1, stops.length - 1);
    // 45° from the junction until the run reaches its own row
    const yAt = (x: number) => {
      if (!track.join) return trunkY + drop;
      const run = track.join === 'start' ? x - x0 : x1 - x;
      return trunkY + Math.sign(drop) * Math.min(Math.abs(drop), run);
    };
    const corner = track.join === 'end' ? x1 - Math.abs(drop) : x0 + Math.abs(drop);
    const pointsBetween = (a: number, b: number): Point[] =>
      [a, ...(track.join && corner > a && corner < b ? [corner] : []), b].map((x) => ({
        x,
        y: yAt(x),
      }));

    let start = 0;
    const isClosed = (i: number) => edges.has(edgeKey(stops[i] ?? '', stops[i + 1] ?? ''));
    for (let i = 0; i < stops.length - 1; i += 1) {
      if (i + 1 < stops.length - 1 && isClosed(i + 1) === isClosed(i)) continue;
      const points = pointsBetween(stopX(start), stopX(i + 1));
      const d = `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
      if (isClosed(i)) {
        const length = points.reduce((sum, point, n) => {
          const before = points[n - 1];
          return before ? sum + Math.hypot(point.x - before.x, point.y - before.y) : sum;
        }, 0);
        // A whole number of dots per run, so runs meet on a dot at junctions
        diagram.closed.push({ d, pitch: length / Math.max(1, Math.round(length / DOT_PITCH)) });
      } else {
        diagram.open.push(d);
      }
      start = i + 1;
    }

    const below = track.row === rows.max || track.join === 'end';
    // Labels sit by their branch's row, even for a stop that lands on the diagonal
    const rowY = trunkY + drop;
    const boxed = !!track.badge && track.row > rows.min && track.row < rows.max;
    stops.forEach((stop, i) => {
      if (!ends.has(stop) || placed.has(stop)) return;
      placed.add(stop);
      const x = stopX(i);
      const y = yAt(x);
      diagram.rings.push({ x, y });
      const text = abbreviateStationName(stop) ?? stop;
      // Where a branch climbs away from this stop, the label keeps to the left of it
      const climbs = tracks.some((t) => t.row < 0 && t.join === 'start' && t.from === stop);
      addLabel({
        text,
        x: climbs ? x + 4 - textWidth(text, true) / 2 : x,
        y: below ? (track.row === rows.max ? bottomLabelY : rowY + 24) : rowY - (boxed ? 12 : 14),
        strong: true,
        // Labels between two branches stay clear of the diagonals and the branch letters
        min: boxed ? x0 + (track.row < 0 ? 1.5 * ROW : ROW / 2 + 2) : 0,
        max: boxed ? right + 8 : width,
      });
    });

    [
      { i: 0, x: x0, outer: track.x[0] === 0 },
      { i: stops.length - 1, x: x1, outer: track.x[1] === 1 },
    ].forEach(({ i, x, outer }) => {
      const stop = stops[i];
      if (!outer || !stop) return;
      const y = yAt(x);
      if (!ends.has(stop)) {
        diagram.terminals.push({ x, y });
        if (!track.badge) {
          quietTerminals.push({ text: abbreviateStationName(stop) ?? stop, x, row: track.row });
        }
      }
      if (i === 0 && track.startBadge) {
        diagram.badges.push({ x: 11, y, letter: track.startBadge });
      }
      if (i > 0 && track.badge) diagram.badges.push({ x: width - 11, y, letter: track.badge });
    });
  });

  labelRows.forEach((labels) => diagram.labels.push(...spaceLabels(labels)));

  const overlaps = (a: StripLabel, b: StripLabel) =>
    Math.abs(a.y - b.y) < 12 &&
    Math.abs(a.x - b.x) < (textWidth(a.text, a.strong) + textWidth(b.text, b.strong)) / 2 + 6;
  const clear = (label: StripLabel) => !diagram.labels.some((other) => overlaps(label, other));
  const quietLabel = (text: string, x: number, y: number): StripLabel => {
    const half = textWidth(text, false) / 2;
    return { text, x: x < width / 2 ? half : width - half, y, strong: false, min: 0, max: width };
  };

  // A quiet name by each open terminal, above the upper ones and below the lowest
  const atLeft = quietTerminals.filter(({ x }) => x < width / 2);
  const lowestLeft = Math.max(...tracks.filter((t) => t.x[0] === 0).map((t) => t.row));
  const leftLabelY = trunkY + lowestLeft * ROW + (lowestLeft ? 24 : 20);
  const leftLabels = atLeft.map(({ text, x, row }) =>
    quietLabel(text, x, row === lowestLeft ? leftLabelY : trunkY + row * ROW - 14)
  );
  if (leftLabels.every(clear)) diagram.labels.push(...leftLabels);
  else {
    // No room above on a phone: name both ends on one line below
    const shared = quietLabel(atLeft.map(({ text }) => text).join(' / '), 0, leftLabelY);
    if (clear(shared)) diagram.labels.push(shared);
  }
  quietTerminals
    .filter(({ x }) => x >= width / 2)
    .map(({ text, x, row }) =>
      quietLabel(text, x, row === rows.max ? bottomLabelY : trunkY + row * ROW - 14)
    )
    .filter(clear)
    .forEach((label) => diagram.labels.push(label));

  return diagram;
};

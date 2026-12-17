import classNames from 'classnames';
import { abbreviateStationName } from '../../constants/stations';
import { Lines } from '../../store';
import { StripModel, lineVar } from '../../utils/events';

interface StripProps {
  line: Lines;
  model: StripModel;
  /** Draw the closed span as a muted solid line instead (a finished shutdown). */
  quiet?: boolean;
  className?: string;
}

const pct = (index: number, count: number) => (count <= 1 ? 0 : (index / (count - 1)) * 100);

/** Anchor a label at x%: left-aligned near the start, right-aligned near the end, centred between. */
const anchorStyle = (x: number) =>
  x < 12
    ? { left: `${x}%` }
    : x > 88
      ? { right: `${100 - x}%` }
      : { left: `${x}%`, transform: 'translateX(-50%)' };

const Ring = ({ x, strong }: { x: number; strong?: boolean }) => (
  <span
    aria-hidden
    className={classNames(
      'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper',
      strong ? 'h-4 w-4 border-[3px] border-ink' : 'h-2.5 w-2.5 border-2'
    )}
    style={{ left: `${x}%`, borderColor: strong ? undefined : 'currentColor' }}
  />
);

/**
 * A line drawn as its above-the-door strip diagram. A shutdown's closed span is dotted between
 * two rings, with the closed stations labelled above and the line's terminals below.
 */
export const Strip = ({ line, model, quiet, className }: StripProps) => {
  const { path, gap } = model;
  const count = path.length;
  const first = path[0]?.stop_name;
  const last = path[count - 1]?.stop_name;
  const color = lineVar(line);

  const from = gap ? pct(gap.from, count) : 0;
  const to = gap ? pct(gap.to, count) : 0;
  const gapStart = gap ? path[gap.from]?.stop_name : undefined;
  const gapEnd = gap ? path[gap.to]?.stop_name : undefined;
  const closeTogether = gap ? to - from < 28 : false;

  const solid = (left: number, right: number) =>
    right > left ? (
      <span
        className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full"
        style={{ left: `${left}%`, width: `${right - left}%`, backgroundColor: color }}
      />
    ) : null;

  return (
    <div className={classNames('w-full', className)} style={{ color }}>
      {gap && (
        <div className="relative h-5 text-label font-bold text-ink">
          {closeTogether ? (
            <span className="absolute whitespace-nowrap" style={anchorStyle((from + to) / 2)}>
              {abbreviateStationName(gapStart)} – {abbreviateStationName(gapEnd)}
            </span>
          ) : (
            <>
              <span className="absolute whitespace-nowrap" style={anchorStyle(from)}>
                {abbreviateStationName(gapStart)}
              </span>
              <span className="absolute whitespace-nowrap" style={anchorStyle(to)}>
                {abbreviateStationName(gapEnd)}
              </span>
            </>
          )}
        </div>
      )}
      <div className="relative mx-2 h-6">
        {gap ? (
          <>
            {solid(0, from)}
            {quiet ? (
              <span
                className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full opacity-35"
                style={{ left: `${from}%`, width: `${to - from}%`, backgroundColor: color }}
              />
            ) : (
              <span
                className="absolute top-1/2 h-2 -translate-y-1/2 opacity-60"
                style={{
                  left: `${from}%`,
                  width: `${to - from}%`,
                  backgroundImage: `radial-gradient(circle, ${color} 3.2px, transparent 3.7px)`,
                  backgroundSize: '12px 8px',
                  backgroundPosition: 'center',
                }}
              />
            )}
            {solid(to, 100)}
            {from > 0 && <Ring x={0} />}
            {to < 100 && <Ring x={100} />}
            <Ring x={from} strong />
            <Ring x={to} strong />
          </>
        ) : (
          <>
            {solid(0, 100)}
            <Ring x={0} />
            <Ring x={100} />
          </>
        )}
      </div>
      <div className="relative h-5 text-caption text-mute">
        {(!gap || gap.from > 0) && (
          <span className="absolute whitespace-nowrap" style={anchorStyle(0)}>
            {abbreviateStationName(first)}
          </span>
        )}
        {(!gap || gap.to < count - 1) && (
          <span className="absolute whitespace-nowrap" style={anchorStyle(100)}>
            {abbreviateStationName(last)}
          </span>
        )}
      </div>
    </div>
  );
};

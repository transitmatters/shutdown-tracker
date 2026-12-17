import classNames from 'classnames';
import { Lines } from '../../store';
import { Station } from '../../types';
import { lineVar } from '../../utils/events';

interface VerticalStripProps {
  line: Lines;
  stations: Station[];
  /** Stations drawn large with an ink ring (your station, or a shutdown's ends). */
  emphasized?: Set<string>;
  /** Stations inside a closed span; the stroke between them is dotted. */
  closed?: Set<string>;
  /** Vertical distance between stations, in px. */
  step?: number;
}

/** A line's strip diagram turned on its side, one row per station. */
export const VerticalStrip = ({
  line,
  stations,
  emphasized = new Set(),
  closed = new Set(),
  step = 32,
}: VerticalStripProps) => {
  const color = lineVar(line);
  return (
    <ol className="relative" style={{ color }}>
      {stations.map((station, i) => {
        const next = stations[i + 1];
        const dotted = next && closed.has(station.stop_name) && closed.has(next.stop_name);
        const strong = emphasized.has(station.stop_name);
        return (
          <li
            key={station.station}
            className="relative flex items-center gap-3.5"
            style={{ height: step }}
          >
            {next && (
              <span
                aria-hidden
                className="absolute left-[14px] w-2"
                style={{
                  top: step / 2,
                  height: step,
                  backgroundColor: dotted ? undefined : color,
                  backgroundImage: dotted
                    ? `radial-gradient(circle, ${color} 3.2px, transparent 3.7px)`
                    : undefined,
                  backgroundSize: dotted ? '8px 10px' : undefined,
                  opacity: dotted ? 0.6 : 1,
                }}
              />
            )}
            <span
              aria-hidden
              className={classNames(
                'relative z-10 shrink-0 rounded-full bg-paper',
                strong
                  ? 'ml-[6px] h-6 w-6 border-4 border-ink'
                  : 'ml-[11px] h-3.5 w-3.5 border-[2.5px]'
              )}
              style={{ borderColor: strong ? undefined : 'currentColor' }}
            />
            <span
              className={classNames(
                'truncate',
                strong ? 'text-item font-extrabold text-ink' : 'text-meta text-mute'
              )}
            >
              {station.stop_name}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

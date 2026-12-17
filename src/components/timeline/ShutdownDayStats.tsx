import classNames from 'classnames';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { InformationCircleIcon } from '@heroicons/react/24/outline';
import { LineFilter } from '../../store';
import { DayCounts, DayStatsRow, lineVar, shutdownDaysByYear } from '../../utils/events';
import { lineDisplayName } from '../../utils/lines';
import { LineBullet } from '../strip/LineBullet';

// Tracking began in late November 2023, too little of the year to compare with the rest
const FIRST_YEAR = 2024;

const EMPTY: DayCounts = { weekday: 0, weekend: 0 };

// The busiest cell is tinted this strongly; capped so cell text keeps its contrast in both themes
const MAX_TINT = 55;

const shortName = (line: DayStatsRow['line']) => lineDisplayName(line).replace(/ Line$/, '');

/**
 * One line's year: weekdays and weekends closed, on a tint of the line's color whose strength
 * is that year's total against the busiest cell in the table. Scheduled years get a dashed
 * outline, the way a projection reads.
 */
const YearCell = ({
  row,
  year,
  max,
  scheduled,
}: {
  row: DayStatsRow;
  year: number;
  max: number;
  scheduled: boolean;
}) => {
  const { weekday, weekend } = row.byYear.get(year) ?? EMPTY;
  const total = weekday + weekend;
  const color = lineVar(row.line);
  const tint = total ? Math.round(6 + (MAX_TINT - 6) * (total / max)) : 0;
  // On a tint, grey text drops below 4.5:1, so tinted cells set everything in ink and rank by
  // weight; an empty cell has no tint and stays grey, which passes on the plain ground
  const count = (value: number) =>
    classNames('text-right text-item', value ? 'font-extrabold' : 'font-normal');
  return (
    <div
      title={`${shortName(row.line)}, ${year}${scheduled ? ' (scheduled)' : ''}: ${weekday} weekdays and ${weekend} weekends closed`}
      className={classNames(
        'grid h-full grid-cols-[auto_1fr] items-baseline gap-x-1.5 rounded-md px-3.5 py-2.5 tabular-nums',
        total ? 'text-ink' : 'text-mute'
      )}
      style={{
        backgroundColor: tint ? `color-mix(in srgb, ${color} ${tint}%, transparent)` : undefined,
        outline: scheduled && total ? `1.5px dashed ${color}` : undefined,
        outlineOffset: '-1.5px',
      }}
    >
      <span className={count(weekday)}>{weekday}</span>
      <span className="text-label">weekdays</span>
      <span className={count(weekend)}>{weekend}</span>
      <span className="text-label">weekends</span>
    </div>
  );
};

const RowName = ({ row }: { row: DayStatsRow }) => (
  <span className="flex items-center gap-2.5 whitespace-nowrap font-bold">
    <LineBullet line={row.line} size="sm" />
    {shortName(row.line)}
  </span>
);

const TITLE = 'Weekdays and weekends closed, by year';

/** How the table counts, behind a labelled help button so it's there when wanted. */
export const HowItsCounted = () => (
  <Popover className="relative shrink-0">
    <PopoverButton className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1 text-meta font-bold text-mute transition-colors hover:text-ink data-[open]:text-ink">
      <InformationCircleIcon className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden />
      {/* Icon only on narrow phones, where the tab row has no room for the words */}
      <span className="sr-only sm:not-sr-only">How it&apos;s counted</span>
    </PopoverButton>
    <PopoverPanel
      anchor={{ to: 'bottom end', gap: 6, padding: 16 }}
      className="z-30 w-80 max-w-[calc(100vw-2rem)] rounded-lg border-[1.5px] border-ink bg-paper p-4 text-meta text-ink shadow-[0_10px_30px_rgba(0,0,0,0.15)]"
    >
      <p>Darker cells: more of that year closed.</p>
      <p className="mt-2">
        Each weekend counts once. Fridays count as weekdays, unless the shutdown starts that Friday
        and continues into the weekend.
      </p>
      <p className="mt-2 text-mute">
        Partial-day closures count as full days, and scheduled dates may change.
      </p>
    </PopoverPanel>
  </Popover>
);

/**
 * Weekdays and weekends closed for each line, by year, as a shaded table: darker cells are
 * years with more of the line closed, so each row's trend shows at a glance and the exact
 * numbers sit in the cells.
 */
export const ShutdownDayStats = ({
  line,
  heading = true,
}: {
  line: LineFilter;
  /** Off when a tab already names the section. */
  heading?: boolean;
}) => {
  const rows = useMemo(() => shutdownDaysByYear(line), [line]);
  const years = [...new Set(rows.flatMap((row) => [...row.byYear.keys()]))]
    .filter((year) => year >= FIRST_YEAR)
    .sort();
  const thisYear = dayjs().year();

  if (!years.length) return null;

  const max = Math.max(
    1,
    ...rows.flatMap((row) =>
      years.map((year) => {
        const { weekday, weekend } = row.byYear.get(year) ?? EMPTY;
        return weekday + weekend;
      })
    )
  );

  return (
    <section aria-label={TITLE} className="mb-8">
      {heading && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-item font-bold [text-wrap:wrap]">{TITLE}</h3>
          <HowItsCounted />
        </div>
      )}

      {/* Desktop: lines down the side, years across */}
      <table className="hidden w-full border-separate border-spacing-1 md:table">
        <thead>
          <tr>
            <th
              scope="col"
              className="w-44 px-1 pb-1 text-left align-bottom text-label font-bold text-mute"
            >
              Line
            </th>
            {years.map((year) => (
              <th key={year} scope="col" className="px-1 pb-1 text-left align-bottom">
                <span className="text-item font-bold tabular-nums">{year}</span>
                {year > thisYear && (
                  <span className="ml-2 text-label font-normal text-mute">scheduled</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.line}>
              <th scope="row" className="px-1 text-left">
                <RowName row={row} />
              </th>
              {years.map((year) => (
                <td key={year} className="h-px p-0">
                  <YearCell row={row} year={year} max={max} scheduled={year > thisYear} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Phones: one block per line, years top to bottom so the trend reads downward */}
      <div className="md:hidden">
        {rows.map((row) => (
          <section
            key={row.line}
            aria-label={shortName(row.line)}
            className="border-t border-rule py-4 first:border-t-0 first:pt-0"
          >
            <h4>
              <RowName row={row} />
            </h4>
            <dl className="mt-3 grid grid-cols-[4.5rem_1fr] items-center gap-x-3 gap-y-1.5">
              {years.map((year) => (
                <div key={year} className="contents">
                  <dt className="text-meta font-bold tabular-nums">
                    {year}
                    {year > thisYear && (
                      <span className="block text-label font-normal text-mute">scheduled</span>
                    )}
                  </dt>
                  <dd>
                    <YearCell row={row} year={year} max={max} scheduled={year > thisYear} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </section>
  );
};

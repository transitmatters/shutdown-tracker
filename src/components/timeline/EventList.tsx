import classNames from 'classnames';
import dayjs from 'dayjs';
import { Fragment } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ShutdownEvent,
  detailsSearch,
  eventEndpoints,
  eventStatus,
  formatRange,
  relativeLabel,
} from '../../utils/events';
import { isCommuterRail, lineDisplayName } from '../../utils/lines';
import { LineBullet } from '../strip/LineBullet';

const groupByMonth = (events: ShutdownEvent[]) => {
  const groups = new Map<string, ShutdownEvent[]>();
  events.forEach((event) => {
    const key = event.start_date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), event]);
  });
  return [...groups.entries()];
};

const Row = ({ event }: { event: ShutdownEvent }) => {
  const { from, to } = eventEndpoints(event);
  const status = eventStatus(event);
  const done = status === 'completed';
  return (
    <li className="border-t border-rule first:border-t-0">
      <Link
        to="/$line"
        params={{ line: event.line }}
        search={detailsSearch(event)}
        className="group grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 py-3.5 md:grid-cols-[170px_auto_1fr_150px] md:items-center"
      >
        <span
          className={classNames(
            'col-span-2 text-item font-bold md:col-span-1',
            done && 'text-mute'
          )}
        >
          {formatRange(event, { year: false })}
          {status === 'active' && (
            <span className="ml-2 rounded-full bg-ink px-2 py-0.5 align-[2px] text-caption font-extrabold uppercase tracking-wide text-paper">
              Now
            </span>
          )}
        </span>
        <LineBullet line={event.line} size="sm" />
        <span className="min-w-0">
          <span
            className={classNames('block font-bold group-hover:underline', done && 'text-mute')}
          >
            {isCommuterRail(event.line) && `${lineDisplayName(event.line)}: `}
            {from} to {to.join(', ')}
          </span>
          {event.reason && <span className="block text-meta text-mute">{event.reason}</span>}
        </span>
        <span
          className={classNames(
            'col-start-2 text-meta tabular-nums md:col-start-auto md:text-right md:text-meta',
            done ? 'text-mute' : 'font-bold'
          )}
        >
          {relativeLabel(event)}
        </span>
      </Link>
    </li>
  );
};

/** Shutdowns grouped by month, with today marked between past and future. */
export const EventList = ({ events }: { events: ShutdownEvent[] }) => {
  // Long shutdowns still in effect sort among finished ones, so mark today before the first
  // shutdown that hasn't started, and only when finished ones are listed above it
  const hasPast = events.some((e) => eventStatus(e) === 'completed');
  const firstFutureId = hasPast ? events.find((e) => eventStatus(e) === 'upcoming')?.id : undefined;

  if (!events.length) {
    return (
      <p className="border-t border-rule py-6 text-body text-mute">
        No shutdowns match these filters.
      </p>
    );
  }

  return (
    <div className="border-t border-rule">
      {groupByMonth(events).map(([month, monthEvents]) => {
        const date = dayjs(`${month}-01`);
        return (
          <section
            key={month}
            className="grid border-b border-rule md:grid-cols-[150px_1fr]"
            aria-label={date.format('MMMM YYYY')}
          >
            <h3 className="pt-4 text-section font-extrabold md:sticky md:top-0 md:self-start md:pb-4">
              {date.format('MMM')}
              <span className="mt-1 block text-label font-normal tracking-normal text-mute">
                {date.format('YYYY')}
              </span>
            </h3>
            <ul>
              {monthEvents.map((event) => (
                <Fragment key={event.id}>
                  {event.id === firstFutureId && (
                    <li className="flex items-center gap-3 py-2 text-caption font-extrabold uppercase tracking-wide">
                      Today, {dayjs().format('MMM D')}
                      <span className="h-0.5 flex-1 bg-ink" />
                    </li>
                  )}
                  <Row event={event} />
                </Fragment>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

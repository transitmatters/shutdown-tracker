import classNames from 'classnames';
import { useState } from 'react';
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { AdjustmentsHorizontalIcon, CheckIcon } from '@heroicons/react/24/outline';
import { Link } from '@tanstack/react-router';
import { LineFilter, Store, useStore } from '../../store';
import { lineVar } from '../../utils/events';
import { isCommuterRail, lineDisplayName } from '../../utils/lines';
import { LineBullet } from '../strip/LineBullet';

const LINE_FILTERS: LineFilter[] = ['all', 'red', 'orange', 'blue', 'green', 'commuter-rail'];

const RANGES: { value: Store['range']; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'All' },
];

const filterLabel = (filter: LineFilter) =>
  filter === 'all' ? 'All lines' : lineDisplayName(filter).replace(/ Line$/, '');

const RangeToggle = ({ className }: { className?: string }) => {
  const { range, setRange } = useStore();
  return (
    <div
      role="group"
      aria-label="Which shutdowns"
      className={classNames(
        'flex overflow-hidden rounded-full border-[1.5px] border-ink text-meta font-bold',
        className
      )}
    >
      {RANGES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={range === value}
          onClick={() => setRange(value)}
          className={classNames(
            'flex-1 px-4 py-1.5 transition-colors',
            range === value ? 'bg-ink text-paper' : 'hover:bg-wash'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

/** Desktop: line chips and the range toggle in one row. */
const InlineFilters = ({ active }: { active: LineFilter }) => (
  <div className="hidden items-center justify-between gap-4 md:flex">
    <nav aria-label="Filter by line">
      <ul className="flex flex-wrap gap-2">
        {LINE_FILTERS.map((filter) => {
          const isActive = filter === active;
          return (
            <li key={filter}>
              <Link
                to="/$line"
                params={{ line: filter }}
                aria-current={isActive ? 'page' : undefined}
                className={classNames(
                  'flex items-center gap-2 rounded-full border-[1.5px] px-3.5 py-1.5 text-meta font-bold transition-colors',
                  isActive ? 'border-ink bg-ink text-paper' : 'border-rule hover:border-ink'
                )}
              >
                {filter !== 'all' && (
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: lineVar(filter) }}
                  />
                )}
                {filterLabel(filter)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
    <RangeToggle className="w-max shrink-0" />
  </div>
);

/** Phones: what's showing, and a Filters button that opens a bottom drawer. */
const DrawerFilters = ({ active }: { active: LineFilter }) => {
  const [open, setOpen] = useState(false);
  const { range } = useStore();
  const rangeLabel = RANGES.find((r) => r.value === range)?.label ?? '';

  return (
    <div className="md:hidden">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-meta">
          <span className="font-bold">{filterLabel(active)}</span>
          <span className="text-mute"> · {rangeLabel}</span>
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex shrink-0 items-center gap-2 rounded-full border-[1.5px] border-ink px-4 py-2 text-meta font-bold transition-colors hover:bg-ink hover:text-paper"
        >
          <AdjustmentsHorizontalIcon className="h-5 w-5" strokeWidth={2} aria-hidden />
          Filters
        </button>
      </div>

      <Transition show={open}>
        <Dialog onClose={setOpen} className="relative z-40">
          <TransitionChild
            enter="ease-out duration-200 motion-reduce:duration-0"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150 motion-reduce:duration-0"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/50" aria-hidden />
          </TransitionChild>
          <div className="fixed inset-x-0 bottom-0">
            <TransitionChild
              enter="ease-[cubic-bezier(0.16,1,0.3,1)] duration-300 motion-reduce:duration-0"
              enterFrom="translate-y-full"
              enterTo="translate-y-0"
              leave="ease-in duration-200 motion-reduce:duration-0"
              leaveFrom="translate-y-0"
              leaveTo="translate-y-full"
            >
              <DialogPanel className="max-h-[85vh] overflow-y-auto rounded-t-2xl border-t-[1.5px] border-ink bg-paper px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 text-ink">
                <span aria-hidden className="mx-auto block h-1 w-10 rounded-full bg-rule" />
                <DialogTitle className="mt-4 text-section font-extrabold">
                  Filter shutdowns
                </DialogTitle>

                <h3 className="mt-5 text-label font-bold text-mute">Line</h3>
                <ul className="mt-1">
                  {LINE_FILTERS.map((filter) => {
                    const isActive = filter === active;
                    return (
                      <li key={filter} className="border-b border-rule last:border-b-0">
                        <Link
                          to="/$line"
                          params={{ line: filter }}
                          aria-current={isActive ? 'page' : undefined}
                          className="flex min-h-12 items-center gap-3 py-2 text-item font-bold"
                        >
                          {filter === 'all' ? (
                            <span
                              aria-hidden
                              className="h-6 w-6 rounded-full border-2 border-rule"
                            />
                          ) : (
                            <LineBullet line={filter} size="sm" />
                          )}
                          <span className="flex-1">{filterLabel(filter)}</span>
                          {isActive && (
                            <CheckIcon className="h-5 w-5" strokeWidth={2.5} aria-hidden />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <h3 className="mt-5 text-label font-bold text-mute">Show</h3>
                <RangeToggle className="mt-2 w-full" />

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-6 w-full rounded-full bg-ink py-3 text-meta font-bold text-paper"
                >
                  Done
                </button>
              </DialogPanel>
            </TransitionChild>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
};

/** Line and range filters: inline on desktop, a bottom drawer on phones. */
export const Filters = ({ line }: { line: LineFilter }) => {
  const active = isCommuterRail(line) ? 'commuter-rail' : line;
  return (
    <>
      <InlineFilters active={active} />
      <DrawerFilters active={active} />
    </>
  );
};

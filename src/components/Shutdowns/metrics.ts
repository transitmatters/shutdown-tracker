import type { UseQueryResult } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { AggregateDataPoint } from '../../api/types';
import { Shutdown } from '../../types';
import { getComparisonWindows } from '../../utils/date';
import { alignToWindow } from '../../utils/travelTimes';
import { AggregateDataResponse } from '../charts/types';

/** What one side of a before/after comparison can show. */
export type MetricValue =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'none' }
  | { kind: 'pending' }
  | { kind: 'ongoing' }
  | { kind: 'value'; seconds: number };

export interface MetricSummary {
  before: MetricValue;
  after: MetricValue;
  /** Seconds after minus before, when both sides have data. */
  change?: number;
}

const median = (points: AggregateDataPoint[]) =>
  Math.round(points.reduce((sum, p) => sum + p['50%'], 0) / points.length);

const valueOf = (
  query: UseQueryResult<AggregateDataResponse>,
  points: AggregateDataPoint[]
): MetricValue => {
  if (query.isPending) return { kind: 'loading' };
  if (query.isError) return { kind: 'error' };
  return points.length ? { kind: 'value', seconds: median(points) } : { kind: 'none' };
};

export const summarizeMetric = (
  shutdown: Shutdown,
  before: UseQueryResult<AggregateDataResponse>,
  after: UseQueryResult<AggregateDataResponse>
): MetricSummary => {
  const windows = getComparisonWindows(shutdown);
  const beforeSlots = alignToWindow(
    before.isSuccess ? before.data.by_date : [],
    windows.before.start
  );
  const afterSlots = alignToWindow(after.isSuccess ? after.data.by_date : [], windows.after.start);
  const beforePoints = beforeSlots.filter((p): p is AggregateDataPoint => p !== null);
  const afterPoints = afterSlots.filter((p): p is AggregateDataPoint => p !== null);

  const now = dayjs();
  const isFuture = now.isBefore(dayjs(shutdown.start_date), 'day');
  const isOngoing = !isFuture && !now.isAfter(dayjs(shutdown.stop_date), 'day');

  const beforeValue = valueOf(before, beforePoints);
  const afterValue: MetricValue = isFuture
    ? { kind: 'pending' }
    : isOngoing
      ? { kind: 'ongoing' }
      : valueOf(after, afterPoints);

  return {
    before: beforeValue,
    after: afterValue,
    change:
      beforeValue.kind === 'value' && afterValue.kind === 'value'
        ? afterValue.seconds - beforeValue.seconds
        : undefined,
  };
};

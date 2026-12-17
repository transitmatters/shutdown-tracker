import { Line } from 'react-chartjs-2';
import type { Chart as ChartJS, ScriptableLineSegmentContext } from 'chart.js';

import 'chartjs-adapter-date-fns';
import React, { useRef } from 'react';
import ChartjsPluginWatermark from 'chartjs-plugin-watermark';
import dayjs from 'dayjs';
import { getComparisonWindows, getFormattedTimeString } from '../../utils/date';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { writeError } from '../../utils/chartError';
import { CHART_COLORS, lineColor } from '../../constants/colors';
import { watermarkLayout } from '../../utils/watermark';
import { AggregateDataPoint } from '../../api/types';
import { useStore } from '../../store';
import { alignToWindow } from '../../utils/travelTimes';
import { eventStatus } from '../../utils/events';
import { AggregateLineProps } from './types';

// Dash the line where it bridges over days with no data
const gapSegment = {
  borderDash: (ctx: ScriptableLineSegmentContext) =>
    ctx.p0.skip || ctx.p1.skip ? [6, 6] : undefined,
};

interface OverlayState {
  failed: boolean;
  loading: boolean;
  beforeCount: number;
  afterCount: number;
  afterDays: number;
  isFutureShutdown: boolean;
  isOngoingShutdown: boolean;
  isRecentlyFinished: boolean;
}

/** The message drawn over the chart, if any. The first matching state wins. */
const overlayMessage = (state: OverlayState): string | undefined => {
  if (state.failed) return "Couldn't load all the data";
  if (state.loading) return 'Loading…';
  if (state.beforeCount === 0 && state.afterCount === 0) return 'No data for these dates';
  if (state.isFutureShutdown) return 'Shutdown has not started: showing recent service only';
  if (state.isOngoingShutdown) return 'Shutdown in progress: after data comes later';
  if (state.isRecentlyFinished && state.afterCount < state.afterDays) {
    return 'Recent data may still be processing';
  }
  return undefined;
};

const toMinutes = (point: AggregateDataPoint | null) =>
  point ? Number((point['50%'] / 60).toFixed(2)) : null;

const generateDayLabels = (daysCount: number): string[] => {
  const labels: string[] = [];
  for (let i = 1; i <= daysCount; i++) {
    labels.push(`Day ${i}`);
  }
  return labels;
};

export const AggregateLineChart: React.FC<AggregateLineProps> = ({
  chartId,
  before,
  after,
  line,
  suggestedYMin,
  suggestedYMax,
  shutdown,
  byTime = false,
}) => {
  const { darkMode } = useStore();

  const windows = getComparisonWindows(shutdown);
  const beforeData = alignToWindow(
    before.isSuccess ? before.data.by_date : [],
    windows.before.start
  );
  const afterData = alignToWindow(after.isSuccess ? after.data.by_date : [], windows.after.start);
  const beforeCount = beforeData.filter(Boolean).length;
  const afterCount = afterData.filter(Boolean).length;

  const isOlderThanTwoWeeks = dayjs().diff(dayjs(shutdown.stop_date), 'day') > 14;
  // Same definition the stats column uses, so the two never disagree (e.g. on the last day)
  const status = eventStatus(shutdown);
  const isFutureShutdown = status === 'upcoming';
  const isOngoingShutdown = status === 'active';
  const isFinishedShutdown = status === 'completed';

  const ref = useRef();
  const isMobile = !useBreakpoint('md');

  const dayLabels = generateDayLabels(beforeData.length);

  // Chart.js reads plugins once, at creation, so the overlay plugin reads the message from a ref
  const overlayRef = useRef<string | undefined>(undefined);
  overlayRef.current = overlayMessage({
    // The after window is in the future until the shutdown ends, so its errors don't count yet
    failed: before.isError || (isFinishedShutdown && after.isError),
    loading: before.isPending || after.isPending,
    beforeCount,
    afterCount,
    afterDays: afterData.length,
    isFutureShutdown,
    isOngoingShutdown,
    isRecentlyFinished: isFinishedShutdown && !isOlderThanTwoWeeks,
  });

  const watermarkOptions = watermarkLayout(isMobile, darkMode);

  return (
    <Line
      id={chartId}
      ref={ref}
      data={{
        labels: dayLabels,
        datasets: [
          {
            label: '14 days before',
            fill: false,
            tension: 0.1,
            borderColor: darkMode ? '#77756f' : '#a8a6a0',
            backgroundColor: darkMode ? '#77756f' : '#a8a6a0',
            pointBackgroundColor: darkMode ? '#77756f' : '#a8a6a0',
            pointHoverRadius: 3,
            pointHoverBackgroundColor: CHART_COLORS.GREY,
            pointRadius: byTime ? 0 : 3,
            pointHitRadius: 10,
            stepped: byTime,
            spanGaps: true,
            segment: gapSegment,
            data: beforeData.map(toMinutes),
          },
          {
            label: '14 days after',
            backgroundColor: lineColor(line, darkMode),
            fill: false,
            tension: 0.1,
            borderColor: lineColor(line, darkMode),
            pointBackgroundColor: lineColor(line, darkMode),
            pointHoverRadius: 3,
            pointHoverBackgroundColor: CHART_COLORS.GREY,
            pointRadius: byTime ? 0 : 3,
            pointHitRadius: 10,
            stepped: byTime,
            spanGaps: true,
            segment: gapSegment,
            data: afterData.map(toMinutes),
          },
        ],
      }}
      options={{
        scales: {
          y: {
            title: {
              display: true,
              text: 'Minutes',
              color: darkMode ? '#a3a19b' : '#63625e',
            },
            ticks: {
              precision: 1,
              color: darkMode ? '#a3a19b' : '#63625e',
            },
            suggestedMin: suggestedYMin,
            suggestedMax: suggestedYMax,
          },
          x: {
            ticks: {
              color: darkMode ? '#a3a19b' : '#63625e',
            },
            type: 'category',
            title: {
              color: darkMode ? '#a3a19b' : '#63625e',
              display: true,
              text: 'Day of the 14-day window',
            },
          },
        },
        responsive: true,
        maintainAspectRatio: false,
        // Data arrives query by query; update in place quickly instead of replaying a full animation
        animation: { duration: 200 },
        // Make the tooltip display all 3 datapoints for each x axis entry.
        interaction: {
          mode: 'index',
          intersect: false,
        },
        // @ts-ignore - Using plugin that requires watermark property
        watermark: watermarkOptions,
        plugins: {
          legend: {
            display: true,
            labels: {
              usePointStyle: true,
              pointStyle: 'line',
              color: darkMode ? '#f2f1ee' : '#141414',
            },
          },
          tooltip: {
            mode: 'index',
            position: 'nearest',
            callbacks: {
              title: (tooltipItems) => {
                const index = tooltipItems[0].dataIndex;
                const beforePointDate = dayjs(windows.before.start).add(index, 'day');
                const afterPointDate = dayjs(windows.after.start).add(index, 'day');

                return `Day ${index + 1}\nBefore: ${beforePointDate.format('MMM D, YYYY')}\nAfter: ${afterPointDate.format('MMM D, YYYY')}`;
              },
              label: (tooltipItem) => {
                return `${tooltipItem.dataset.label}: ${getFormattedTimeString(
                  tooltipItem.parsed.y,
                  'minutes'
                )}`;
              },
            },
          },
        },
      }}
      plugins={[
        {
          id: 'customTitleAggregate',
          afterDraw: (chart: ChartJS) => {
            if (overlayRef.current) writeError(chart, overlayRef.current);
          },
        },
        ChartjsPluginWatermark,
      ]}
    />
  );
};

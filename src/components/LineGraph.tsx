import 'chartjs-adapter-date-fns';

import React, { useMemo, useRef } from 'react';
import { Bar } from 'react-chartjs-2';
import { useNavigate } from '@tanstack/react-router';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { enUS } from 'date-fns/locale';
import { type ChartDataset } from 'chart.js';
import ChartjsPluginWatermark from 'chartjs-plugin-watermark';
import { LineFilter, Lines, useStore } from '../store';
import { lineColor } from '../constants/colors';
import { isCommuterRail, isLine, lineDisplayName, matchesLineFilter } from '../utils/lines';
import { shutdowns } from '../constants/shutdowns';
import { watermarkLayout } from '../utils/watermark';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { Shutdown } from '../types';
import { abbreviateStationName } from '../constants/stations';

dayjs.extend(utc);

interface LineGraphProps {
  line: LineFilter;
}

const stationPairLabel = (shutdown: Shutdown, line: string) => {
  const pair = `${abbreviateStationName(shutdown.start_station?.stop_name)}-${abbreviateStationName(shutdown.end_station?.stop_name)}`;
  // Commuter rail routes share stations (e.g. Braintree-South Station), so name the route
  return isCommuterRail(line) ? `${lineDisplayName(line).replace(/ Line$/, '')}: ${pair}` : pair;
};

type TimelineBar = {
  x: string[];
  y: string[];
  id: string;
  start_station?: string;
  end_station?: string;
  line: string;
};

// Dataset keys are a line or 'commuter-rail'; narrow with a guard rather than a cast
const datasetColor = (key: string, dark?: boolean) => {
  if (key === 'commuter-rail') return lineColor('commuter-rail', dark);
  return isLine(key) ? lineColor(key, dark) : undefined;
};

// Every commuter rail route is drawn as one purple dataset
const datasetKey = (line: string) => (isCommuterRail(line) ? 'commuter-rail' : (line as Lines));

export const LineGraph: React.FunctionComponent<LineGraphProps> = ({ line: selectedLine }) => {
  const { darkMode, range } = useStore();
  const isMobile = !useBreakpoint('sm');

  const ref = useRef();
  const navigate = useNavigate({});

  // Calculate the maximum date to show: 1 year ahead or latest shutdown, whichever is smaller
  const maxDateToShow = useMemo(() => {
    const oneYearAhead = dayjs(new Date()).add(1, 'year');
    const allShutdownDates = Object.values(shutdowns)
      .flat()
      .map((sd) => dayjs(sd.stop_date))
      .filter((date) => date.isAfter(dayjs(new Date())));

    if (allShutdownDates.length === 0) {
      return oneYearAhead;
    }

    const latestShutdownDate = allShutdownDates.reduce((latest, current) =>
      current.isAfter(latest) ? current : latest
    );

    // Add a day buffer so the shutdown that defines this boundary isn't excluded
    // by the strict `isBefore` comparisons below.
    return (latestShutdownDate.isBefore(oneYearAhead) ? latestShutdownDate : oneYearAhead).add(
      1,
      'day'
    );
  }, []);

  const routes = useMemo(
    () =>
      Array.from(
        new Set(
          Object.entries(shutdowns)
            .filter(([line]) => matchesLineFilter(line, selectedLine))
            .map(([line, shutdowns]): [string, Shutdown[]] => [
              line,
              shutdowns.filter((sd) =>
                range === 'upcoming'
                  ? dayjs(new Date()).isBefore(dayjs(sd.stop_date)) &&
                    dayjs(sd.stop_date).isBefore(maxDateToShow)
                  : range === 'past'
                    ? dayjs(new Date()).isAfter(dayjs(sd.start_date))
                    : true
              ),
            ])
            .map(([line, shutdowns]) => shutdowns.map((sd) => stationPairLabel(sd, line)))
            .flat()
        )
      ),
    [range, selectedLine, maxDateToShow]
  );

  const mappedShutdowns = useMemo(
    () =>
      Object.entries(shutdowns)
        .filter(([line]) => matchesLineFilter(line, selectedLine))
        .map(([line, shutdowns]): [string, TimelineBar[]] => {
          const mappedData = shutdowns
            .filter((sd) =>
              range === 'upcoming'
                ? dayjs(new Date()).isBefore(dayjs(sd.stop_date)) &&
                  dayjs(sd.stop_date).isBefore(maxDateToShow)
                : range === 'past'
                  ? dayjs(new Date()).isAfter(dayjs(sd.start_date))
                  : true
            )
            .map((sd) => {
              const sdStartDate = dayjs.utc(sd.start_date);
              const sdEndDate = dayjs.utc(sd.stop_date);
              const szTimePeriod = [
                sdStartDate.format('YYYY-MM-DD'),
                sdEndDate.format('YYYY-MM-DD'),
              ];
              return {
                x: szTimePeriod,
                y: szTimePeriod,
                id: stationPairLabel(sd, line),
                start_station: sd.start_station?.stop_name,
                end_station: sd.end_station?.stop_name,
                line: line,
              };
            });
          return [line, mappedData];
        })
        .reduce<Record<string, TimelineBar[]>>((acc, [line, mappedData]) => {
          const key = datasetKey(line);
          acc[key] = [...(acc[key] ?? []), ...mappedData];
          return acc;
        }, {}),
    [range, selectedLine, maxDateToShow]
  );

  const singleDataset = Object.keys(mappedShutdowns).length <= 1;

  const xMin = range === 'upcoming' ? dayjs(new Date()) : dayjs(new Date(2023, 11, 10));
  const xMax = range === 'past' ? dayjs(new Date()) : maxDateToShow;
  const spanMonths = xMax.diff(xMin, 'month');
  const monthStep = spanMonths > 30 ? 3 : spanMonths > 14 ? 2 : 1;

  // One row per segment, plus room for the axis
  const chartHeight = Math.max(240, routes.length * 26 + 70);

  return (
    <figure className="mb-8 w-full">
      <figcaption className="sr-only">Chart of shutdowns by segment and date</figcaption>
      <div className="relative" style={{ height: chartHeight }}>
        <Bar
          ref={ref}
          id={`gnatt-chart`}
          height={chartHeight}
          data={{
            labels: routes,
            datasets: Object.entries(mappedShutdowns).map(([line, s]) => {
              const datasetObject: ChartDataset<'bar', typeof s> = {
                borderWidth: 2,
                borderColor: datasetColor(line, darkMode),
                backgroundColor: datasetColor(line, darkMode),
                borderSkipped: false,
                // Single-day shutdowns start and stop on the same date, so keep them visible
                minBarLength: 4,
                data: s,
                barPercentage: singleDataset ? 0.95 : 50,
                categoryPercentage: singleDataset ? 1 : 0.05,
              };

              return datasetObject;
            }),
          }}
          plugins={[ChartjsPluginWatermark]}
          options={{
            parsing: { yAxisKey: 'id' },
            maintainAspectRatio: false,
            responsive: true,
            indexAxis: 'y',
            scales: {
              x: {
                type: 'time',
                min:
                  range === 'upcoming'
                    ? dayjs(new Date()).toISOString()
                    : dayjs(new Date(2023, 11, 10)).toISOString(),
                max:
                  range === 'past' ? dayjs(new Date()).toISOString() : maxDateToShow.toISOString(),
                // Fewer ticks over long spans so labels can stay horizontal
                time: { unit: 'month' },
                adapters: {
                  date: {
                    locale: enUS,
                  },
                },
                display: true,
                offset: true,
                grid: { color: darkMode ? '#2e2d2a' : '#ece9e3' },
                ticks: {
                  color: darkMode ? '#a3a19b' : '#63625e',
                  font: { size: 12 },
                  stepSize: monthStep,
                  maxRotation: 0,
                  // stepSize already thins the ticks; autoSkip could drop the one carrying the year
                  autoSkip: false,
                  // "Jan / 2025" where the year changes (and on the first tick), else just "Feb"
                  callback: (value, index, ticks) => {
                    const date = dayjs(value);
                    const prev = ticks[index - 1];
                    const newYear = !prev || dayjs(prev.value).year() !== date.year();
                    return newYear ? [date.format('MMM'), date.format('YYYY')] : date.format('MMM');
                  },
                },
              },
              y: {
                position: 'top',
                beginAtZero: true,
                grid: { color: darkMode ? '#2e2d2a' : '#ece9e3' },
                ticks: {
                  color: darkMode ? '#f2f1ee' : '#141414',
                  font: { size: 12 },
                  // Put the commuter rail route on its own line so labels fit on phones
                  callback: function (value) {
                    const label = this.getLabelForValue(value as number);
                    return isMobile && label.includes(': ') ? label.split(': ') : label;
                  },
                },
              },
            },
            onHover: (event, elements) => {
              // @ts-expect-error TS doesn't think target has `style` (rude), but it does
              event.native.target.style.cursor = elements?.[0] ? 'pointer' : 'default';
            },
            onClick: (__, elements) => {
              if (elements.length >= 1) {
                const {
                  x: [startDate, endDate],
                  start_station,
                  end_station,
                  line,
                } = elements[0].element['$context'].raw;

                navigate({
                  to: '/$line',
                  params: { line: line },
                  search: { start_date: startDate, end_date: endDate, start_station, end_station },
                });
              }
            },
            // @ts-expect-error The watermark plugin doesn't have typescript support
            watermark: watermarkLayout(isMobile, darkMode),
            plugins: {
              tooltip: {
                callbacks: {
                  label: () => {
                    return '';
                  },
                  beforeBody: (context) => {
                    const start = context[0].parsed._custom?.barStart;
                    const end = context[0].parsed._custom?.barEnd;
                    if (!(start && end)) return 'Unknown dates';
                    const startUTC = dayjs.utc(start);
                    const endUTC = dayjs.utc(end);
                    return `${startUTC.format('MMM D, YYYY')} - ${dayjs(endUTC).format(
                      'MMM D, YYYY'
                    )}`;
                  },
                },
              },
              legend: {
                display: false,
              },
              annotation: {
                annotations: {
                  line1: {
                    type: 'line',
                    xMin: dayjs(new Date()).toISOString(),
                    xMax: dayjs(new Date()).toISOString(),
                    borderColor: darkMode ? '#f2f1ee' : '#141414',
                    borderWidth: 2,
                    label: {
                      content: 'Today',
                      display: true,
                      position: 'end',
                    },
                  },
                },
              },
            },
          }}
        />
      </div>
    </figure>
  );
};

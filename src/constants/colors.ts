import { Lines } from '../store';
import { isCommuterRail } from '../utils/lines';

export const hexWithAlpha = (hexColor: string, alpha: number) => {
  const opacity = Math.round(Math.min(Math.max(alpha || 1, 0), 1) * 255);
  return hexColor + opacity.toString(16).toUpperCase();
};

export const COLORS = {
  mbta: {
    red: '#da291c',
    orange: '#ed8b00',
    blue: '#003da5',
    green: '#00843d',
    bus: '#FFC72C',
    commuterRail: '#80276c',
  },
  charts: {
    fillBackgroundColor: '#bfc8d680',
    fillBackgroundColorHourly: '#88aee680',
    pointBackgroundColor: '#1c1c1c',
    pointColor: '#1c1c1c',
  },
  tm: {
    red: '#a31e1e',
    grey: '#2e2d2c',
  },
  design: {
    darkGrey: '#353535',
    sideBar: '#403e3e',
    subtitleGrey: '#808080',
    lightGrey: '#DADADA',
    background: '#F6F6F6',
  },
};

// Colors for charts
export const CHART_COLORS = {
  GREY: '#1c1c1c',
  GREEN: '#64b96a',
  YELLOW: '#f5ed00',
  RED: '#c33149',
  PURPLE: '#bb5cc1',
  FILL: '#bfc8d680',
  FILL_HOURLY: '#88aee680',
  DARK_LINE: '#303030a0',
  ANNOTATIONS: hexWithAlpha('#202020', 0.4),
  BLOCKS: hexWithAlpha('#202020', 0.2),
};

// Lightened for dark mode so strokes keep 3:1 against the near-black ground (matches index.css)
const DARK_LINE_COLORS = {
  red: '#ef4a3d',
  orange: '#f59a1b',
  blue: '#5b8be0',
  green: '#2fae66',
  commuterRail: '#c065ab',
};

export const lineColor = (line: Lines | 'commuter-rail', dark = false) => {
  const palette = dark ? DARK_LINE_COLORS : COLORS.mbta;
  return line === 'commuter-rail' || isCommuterRail(line) ? palette.commuterRail : palette[line];
};

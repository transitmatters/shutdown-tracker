import { Chart } from 'chart.js';

const txtColor = '#8a8984';

function font(size_px = 16) {
  return `700 ${size_px}px "Schibsted Grotesk", system-ui, sans-serif`;
}

export const writeError = (chart: Chart, errorMsg = 'No data for these dates') => {
  const { ctx } = chart;
  ctx.save();

  const { width } = chart;
  const { height } = chart;
  const centerX = width / 2;
  const centerY = height / 2;

  /* shrink font on smaller screens */
  const fontSize = 16;
  ctx.font = font(fontSize);

  ctx.fillStyle = txtColor;
  ctx.textAlign = 'center';
  ctx.fillText(errorMsg, centerX, centerY);

  ctx.restore();
};

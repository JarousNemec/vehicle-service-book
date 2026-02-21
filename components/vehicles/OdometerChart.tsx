'use client';

import { useMemo } from 'react';
import { formatDateCzech } from '@/lib/utils/date-format';
import type { OdometerChartPoint } from '@/lib/types';
import styles from './OdometerChart.module.scss';

interface OdometerChartProps {
  points: OdometerChartPoint[];
  odometerType: 'km' | 'mth';
}

const VIEW_W = 600;
const VIEW_H = 220;
const PAD_LEFT = 62;
const PAD_RIGHT = 16;
const PAD_TOP = 16;
const PAD_BOTTOM = 44;
const CHART_W = VIEW_W - PAD_LEFT - PAD_RIGHT;
const CHART_H = VIEW_H - PAD_TOP - PAD_BOTTOM;
const Y_TICKS = 5;
const MAX_X_LABELS = 4;

function niceStep(range: number, ticks: number): number {
  const rough = range / ticks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalized = rough / magnitude;
  let nice: number;
  if (normalized <= 1) nice = 1;
  else if (normalized <= 2) nice = 2;
  else if (normalized <= 5) nice = 5;
  else nice = 10;
  return nice * magnitude;
}

export default function OdometerChart({ points, odometerType }: OdometerChartProps) {
  const sorted = useMemo(
    () => [...points].sort((a, b) => a.date.localeCompare(b.date)),
    [points]
  );

  if (sorted.length < 2) {
    return (
      <div className={styles.empty}>
        Přidejte alespoň 2 záznamy pro zobrazení grafu.
      </div>
    );
  }

  const unit = odometerType === 'km' ? 'km' : 'mth';

  const values = sorted.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;
  const step = niceStep(range, Y_TICKS);
  const yMin = Math.floor(minVal / step) * step;
  const yMax = Math.ceil(maxVal / step) * step;
  const yRange = yMax - yMin || step;

  const yTicks: number[] = [];
  for (let v = yMin; v <= yMax + step * 0.01; v += step) {
    yTicks.push(Math.round(v));
  }

  // X positions by date (evenly spaced by index)
  const n = sorted.length;
  const toX = (i: number) => PAD_LEFT + (i / (n - 1)) * CHART_W;
  const toY = (v: number) => PAD_TOP + CHART_H - ((v - yMin) / yRange) * CHART_H;

  // Polyline path
  const pathD = sorted
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.value).toFixed(1)}`)
    .join(' ');

  // X labels: first, last, and up to 2 evenly distributed in between
  const xLabelIndices: number[] = [0];
  if (n > 2) {
    const inner = Math.min(MAX_X_LABELS - 2, n - 2);
    for (let k = 1; k <= inner; k++) {
      xLabelIndices.push(Math.round((k / (inner + 1)) * (n - 1)));
    }
  }
  xLabelIndices.push(n - 1);
  const uniqueXIndices = [...new Set(xLabelIndices)];

  return (
    <div className={styles.chart}>
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className={styles.chart__svg}
        aria-label="Graf tachometru"
        role="img"
      >
        {/* Grid lines */}
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <line
              key={tick}
              x1={PAD_LEFT}
              y1={y}
              x2={PAD_LEFT + CHART_W}
              y2={y}
              className={styles.chart__grid}
            />
          );
        })}

        {/* Y axis labels */}
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <text key={tick} x={PAD_LEFT - 6} y={y + 4} className={styles.chart__axisLabel} textAnchor="end">
              {tick.toLocaleString('cs-CZ')}
            </text>
          );
        })}

        {/* Y axis unit */}
        <text
          x={PAD_LEFT - 6}
          y={PAD_TOP - 4}
          className={styles.chart__unitLabel}
          textAnchor="end"
        >
          {unit}
        </text>

        {/* X axis labels */}
        {uniqueXIndices.map((i) => {
          const x = toX(i);
          const label = formatDateCzech(sorted[i].date + 'T12:00:00');
          return (
            <text
              key={i}
              x={x}
              y={VIEW_H - PAD_BOTTOM + 16}
              className={styles.chart__axisLabel}
              textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
            >
              {label}
            </text>
          );
        })}

        {/* Connecting line */}
        <path d={pathD} className={styles.chart__line} />

        {/* Data points */}
        {sorted.map((p, i) => {
          const cx = toX(i);
          const cy = toY(p.value);
          const tooltipText = `${formatDateCzech(p.date + 'T12:00:00')}: ${p.value.toLocaleString('cs-CZ')} ${unit}${p.label ? ' — ' + p.label : ''}`;
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={5}
              className={
                p.source === 'service_record'
                  ? styles.chart__dotService
                  : styles.chart__dotReading
              }
            >
              <title>{tooltipText}</title>
            </circle>
          );
        })}
      </svg>

      {/* Legend */}
      <div className={styles.chart__legend}>
        <span className={styles.chart__legendItem}>
          <svg width="12" height="12" viewBox="0 0 12 12">
            <circle cx="6" cy="6" r="5" className={styles.chart__dotService} />
          </svg>
          Servisní záznam
        </span>
        <span className={styles.chart__legendItem}>
          <svg width="12" height="12" viewBox="0 0 12 12">
            <circle cx="6" cy="6" r="5" className={styles.chart__dotReading} />
          </svg>
          Odečet tachometru
        </span>
      </div>
    </div>
  );
}

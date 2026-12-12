import { COLORS } from './theme';
import useViewBoxHeight from './useViewBoxHeight';

export interface BoxStats {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  lowFence: number;
  highFence: number;
  outliers?: number[];
}

interface Props {
  stats: BoxStats;
  color?: string;
  categoryLabel?: string;
  valueLabel?: string;
  fontScale?: number;
}

const AXIS_INK = '#374151';
const MUTED = '#6B7280';
const GRID = '#E3E6EC';
const BASELINE = '#C2C8D2';
const MEDIAN_COLOR = COLORS[4];

const TICK_FONT = 2.7;
const VALUE_FONT = 2.5;
const MEDIAN_FONT = 2.9;
const TITLE_FONT = 2.5;
const PLOT_LEFT = 5;
const PLOT_RIGHT = 95;

function niceTicks(lo: number, hi: number, target = 6) {
  const span = Math.max(hi - lo, 1);
  const rough = span / Math.max(target - 1, 1);
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((c) => c >= rough) ?? 10 * power;
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const ticks: number[] = [];

  for (let value = start; value <= end + step / 1000; value += step) {
    ticks.push(value);
  }

  return { start, end, ticks };
}

function formatValue(value: number) {
  const digits = Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2;
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}

export default function BoxSeries({
  stats,
  color = COLORS[0],
  categoryLabel = 'จำนวนสินค้าต่อรายการ',
  valueLabel = 'ชิ้น',
  fontScale = 1,
}: Props) {
  const { ref, viewBoxH } = useViewBoxHeight();
  const H = viewBoxH > 0 ? viewBoxH : 56;
  const axisY = H - 4;
  const centerY = 7 + (axisY - 7) * 0.5;
  const boxH = Math.min(11, Math.max(7, H * 0.18));

  const whiskerLow = Math.max(stats.min, stats.lowFence);
  const whiskerHigh = Math.min(stats.max, stats.highFence);
  const outliers = stats.outliers ?? [];
  const dataHigh = Math.max(whiskerHigh, stats.max, ...outliers);
  const lo = Math.max(0, Math.min(whiskerLow, stats.q1));
  const { start, end, ticks } = niceTicks(lo, dataHigh);
  const plotW = PLOT_RIGHT - PLOT_LEFT;
  const xOf = (value: number) => PLOT_LEFT + ((value - start) / Math.max(end - start, 1)) * plotW;

  const xLow = xOf(whiskerLow);
  const xHigh = xOf(whiskerHigh);
  const xQ1 = xOf(stats.q1);
  const xQ3 = xOf(stats.q3);
  const xMed = xOf(stats.median);
  const boxTop = centerY - boxH / 2;
  const boxBottom = centerY + boxH / 2;

  const tickFont = TICK_FONT * fontScale;
  const valueFont = VALUE_FONT * fontScale;
  const medianFont = MEDIAN_FONT * fontScale;
  const titleFont = TITLE_FONT * fontScale;
  const outlierLabel = outliers.length > 0 ? `${outliers.length} ค่า` : '';

  return (
    <div ref={ref} style={{ width: '100%', height: '100%' }}>
      <svg
        viewBox={`0 0 100 ${H}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`boxplot ${categoryLabel}`}
      >
        <text x={PLOT_LEFT - 1} y={3.4} fontSize={titleFont} fill={MUTED}>
          {categoryLabel}
        </text>
        <text x={PLOT_RIGHT + 1} y={3.4} fontSize={titleFont - 0.3} fill={MUTED} textAnchor="end">
          {valueLabel}
        </text>

        {ticks.map((tick) => {
          const x = xOf(tick);
          return (
            <g key={tick}>
              <line
                x1={x}
                y1={6.2}
                x2={x}
                y2={axisY}
                stroke={tick === start ? BASELINE : GRID}
                strokeWidth={0.22}
                strokeDasharray="0.7 0.7"
              />
              <text
                x={x}
                y={axisY + 2.7}
                textAnchor="middle"
                fontSize={tickFont}
                fill={AXIS_INK}
              >
                {formatValue(tick)}
              </text>
            </g>
          );
        })}

        <line x1={PLOT_LEFT} y1={axisY} x2={PLOT_RIGHT} y2={axisY} stroke={BASELINE} strokeWidth={0.3} />

        <line x1={xLow} y1={centerY} x2={xQ1} y2={centerY} stroke={color} strokeWidth={0.35} />
        <line x1={xQ3} y1={centerY} x2={xHigh} y2={centerY} stroke={color} strokeWidth={0.35} />
        <line x1={xLow} y1={centerY - 2.4} x2={xLow} y2={centerY + 2.4} stroke={color} strokeWidth={0.35} />
        <line x1={xHigh} y1={centerY - 2.4} x2={xHigh} y2={centerY + 2.4} stroke={color} strokeWidth={0.35} />

        <rect
          x={xQ1}
          y={boxTop}
          width={Math.max(xQ3 - xQ1, 0.5)}
          height={boxH}
          rx={0.6}
          fill={`${color}22`}
          stroke={color}
          strokeWidth={0.4}
        />
        <line x1={xMed} y1={boxTop} x2={xMed} y2={boxBottom} stroke={MEDIAN_COLOR} strokeWidth={0.7} />

        <text x={xLow} y={centerY - 2.9} textAnchor="middle" fontSize={valueFont} fill={AXIS_INK}>
          {formatValue(whiskerLow)}
        </text>
        <text x={xHigh} y={centerY + 3.9} textAnchor="middle" fontSize={valueFont} fill={AXIS_INK}>
          {formatValue(whiskerHigh)}
        </text>

        <text x={xQ1} y={boxBottom + 2.9} textAnchor="middle" fontSize={valueFont - 0.2} fill={MUTED}>
          Q1 {formatValue(stats.q1)}
        </text>
        <text x={xQ3} y={boxBottom + 2.9} textAnchor="middle" fontSize={valueFont - 0.2} fill={MUTED}>
          Q3 {formatValue(stats.q3)}
        </text>
        <text
          x={xMed}
          y={boxTop - 1.7}
          textAnchor="middle"
          fontSize={medianFont}
          fontWeight={700}
          fill={MEDIAN_COLOR}
        >
          มัธยฐาน {formatValue(stats.median)}
        </text>

        {outliers.map((value) => (
          <circle
            key={value}
            cx={xOf(value)}
            cy={centerY}
            r={0.65}
            fill="#fff"
            stroke={MEDIAN_COLOR}
            strokeWidth={0.35}
          />
        ))}

        {outliers.length > 0 && (
          <text
            x={outliers.reduce((sum, value) => sum + xOf(value), 0) / outliers.length}
            y={boxTop - 3.4}
            textAnchor="middle"
            fontSize={valueFont - 0.1}
            fill={MEDIAN_COLOR}
          >
            {outlierLabel}
          </text>
        )}
      </svg>
    </div>
  );
}

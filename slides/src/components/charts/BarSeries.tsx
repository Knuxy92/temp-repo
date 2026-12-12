import { COLORS } from './theme';
import useViewBoxHeight from './useViewBoxHeight';

type Datum = { name: string; sum: number; mean?: number; count?: number };

interface Props {
  data: Datum[];
  valueKey?: 'sum' | 'mean' | 'count';
  color?: string;
  nameKey?: 'name' | 'label';
  labelWidth?: number;
  fontScale?: number;
  minHeight?: number;
  rowHeight?: number;
  unitLabel?: string;
  categoryLabel?: string;
}

const ROW_H = 11;
const TOP_PAD = 8;
const LABEL_FONT = 3.1;
const VALUE_FONT = 3.2;
const AXIS_FONT = 3;
const RIGHT_GUTTER = 17;
const BAR_RADIUS = 0.9;
const GRID = '#E3E6EC';
const BASELINE = '#C2C8D2';

function formatValue(value: number) {
  const digits = Math.abs(value) >= 100 ? 0 : 1;
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}

function niceScale(max: number, target = 4) {
  const rough = max / target;
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 5, 10].map((m) => m * power).find((c) => c >= rough) ?? 10 * power;
  const niceMax = Math.ceil(max / step) * step;

  const ticks: number[] = [];
  for (let value = 0; value <= niceMax + step / 1000; value += step) {
    ticks.push(value);
  }

  return { ticks, niceMax };
}

function barPath(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, height / 2, width);
  const bottom = y + height;
  return [
    `M ${x} ${y}`,
    `H ${x + width - r}`,
    `A ${r} ${r} 0 0 1 ${x + width} ${y + r}`,
    `V ${bottom - r}`,
    `A ${r} ${r} 0 0 1 ${x + width - r} ${bottom}`,
    `H ${x}`,
    'Z',
  ].join(' ');
}

export default function BarSeries({
  data,
  valueKey = 'sum',
  color = COLORS[0],
  nameKey = 'name',
  labelWidth = 34,
  fontScale = 1,
  minHeight = 46,
  rowHeight = ROW_H,
  unitLabel = 'บาท',
  categoryLabel,
}: Props) {
  const values = data.map((row) => Number(row[valueKey] ?? 0));
  const maxValue = Math.max(...values, 1);
  const { ref, viewBoxH } = useViewBoxHeight();

  const axisFont = AXIS_FONT * fontScale;
  const labelFont = LABEL_FONT * fontScale;
  const valueFont = VALUE_FONT * fontScale;
  const bottomPad = Math.max(6, axisFont + 3.4);
  const naturalHeight = TOP_PAD + data.length * rowHeight + bottomPad;
  const minRowsH = data.length * Math.max(labelFont, valueFont) + TOP_PAD * 2 + bottomPad;
  const height = viewBoxH > 0 ? Math.max(viewBoxH, minRowsH) : Math.max(naturalHeight, minHeight);
  const plotX = labelWidth;
  const plotW = 100 - plotX - RIGHT_GUTTER;

  // ลดจำนวน tick เองเมื่อกราฟแคบ เพื่อไม่ให้ตัวเลขบนแกนชนกัน
  let scale = niceScale(maxValue, 4);
  for (const target of [4, 3, 2]) {
    scale = niceScale(maxValue, target);
    const labelW = formatValue(scale.niceMax).length * axisFont * 0.62;
    if (plotW / Math.max(scale.ticks.length - 1, 1) >= labelW * 1.4) break;
  }
  const { ticks, niceMax } = scale;
  const rowH = Math.max((height - TOP_PAD - bottomPad) / Math.max(data.length, 1), 1);
  const barH = Math.max(rowH - 3.4, rowH * 0.55, 1);
  const plotH = rowH * data.length;
  const plotTop = Math.max(TOP_PAD, (height - bottomPad - plotH) / 2);
  const plotBottom = plotTop + plotH;
  const tickY = plotBottom + axisFont + 2.2;

  return (
    <div ref={ref} style={{ width: '100%', height: '100%' }}>
      <svg
        viewBox={`0 0 100 ${height}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="กราฟแท่งเปรียบเทียบ"
      >
      <text x={plotX + plotW} y={plotTop - 2} textAnchor="end" fontSize={axisFont} fill="#6B7280">
        {unitLabel}
      </text>

      {categoryLabel && (
        <text x={0.4} y={plotTop - 2} textAnchor="start" fontSize={axisFont} fill="#6B7280">
          {categoryLabel}
        </text>
      )}

      {ticks.map((tick) => {
        const x = plotX + (tick / niceMax) * plotW;
        return (
          <g key={tick}>
            <line
              x1={x}
              y1={plotTop - 2}
              x2={x}
              y2={plotBottom + 1}
              stroke={tick === 0 ? BASELINE : GRID}
              strokeWidth={0.25}
            />
            <text x={x} y={tickY} textAnchor="middle" fontSize={axisFont} fill="#6B7280">
              {formatValue(tick)}
            </text>
          </g>
        );
      })}

      {data.map((row, index) => {
        const value = Number(row[valueKey] ?? 0);
        const barW = Math.max((value / niceMax) * plotW, 0.5);
        const y = plotTop + index * rowH + 1.7;
        const baseY = y + barH / 2 + valueFont * 0.36;

        return (
          <g key={`${row[nameKey]}-${index}`}>
            <text x={plotX - 2.4} y={baseY} textAnchor="end" fontSize={labelFont} fill="#374151">
              {row[nameKey]}
            </text>
            <path
              d={barPath(plotX, y, barW, barH, BAR_RADIUS)}
              fill={index === 0 ? color : `${color}66`}
            />
            <text
              x={plotX + barW + 1.8}
              y={baseY}
              textAnchor="start"
              fontSize={valueFont}
              fontWeight={600}
              fill="#111827"
              paintOrder="stroke"
              stroke="#FFFFFF"
              strokeWidth={0.8}
              strokeLinejoin="round"
            >
              {formatValue(value)}
            </text>
          </g>
        );
      })}
    </svg>
    </div>
  );
}
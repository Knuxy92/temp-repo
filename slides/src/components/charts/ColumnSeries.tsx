import { COLORS } from './theme';
import useViewBoxHeight from './useViewBoxHeight';

type Datum = { name: string; sum: number; mean?: number; count?: number };

interface Props {
  data: Datum[];
  valueKey?: 'sum' | 'mean' | 'count';
  color?: string;
  fontScale?: number;
  minHeight?: number;
}

// กราฟแท่งแนวตั้ง สำหรับข้อมูลน้อยกลุ่ม (2-4 แท่ง) ชื่อสั้น
// ถ้ามีหลายกลุ่มหรือชื่อยาว ให้ใช้ BarSeries (แนวนอน) แทน
const LABEL_FONT = 3.4;
const VALUE_FONT = 3.6;
const AXIS_FONT = 2.9;
const LEFT = 16;
const RIGHT = 2;
const RADIUS = 0.9;
const GRID = '#E3E6EC';
const BASELINE = '#C2C8D2';

function formatValue(value: number) {
  const digits = Math.abs(value) >= 100 ? 0 : 1;
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}

function niceScale(max: number, target = 3) {
  const rough = max / target;
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((c) => c >= rough) ?? 10 * power;
  const niceMax = Math.ceil(max / step) * step;

  const ticks: number[] = [];
  for (let value = 0; value <= niceMax + step / 1000; value += step) {
    ticks.push(value);
  }

  return { ticks, niceMax };
}

// มุมบนมน ฐานเหลี่ยม
function columnPath(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height);
  const bottom = y + height;
  return [
    `M ${x} ${bottom}`,
    `V ${y + r}`,
    `A ${r} ${r} 0 0 1 ${x + r} ${y}`,
    `H ${x + width - r}`,
    `A ${r} ${r} 0 0 1 ${x + width} ${y + r}`,
    `V ${bottom}`,
    'Z',
  ].join(' ');
}

export default function ColumnSeries({
  data,
  valueKey = 'sum',
  color = COLORS[0],
  fontScale = 1,
  minHeight = 70,
}: Props) {
  const values = data.map((row) => Number(row[valueKey] ?? 0));
  const { ticks, niceMax } = niceScale(Math.max(...values, 1));
  const { ref, viewBoxH } = useViewBoxHeight();

  const axisFont = AXIS_FONT * fontScale;
  const labelFont = LABEL_FONT * fontScale;
  const valueFont = VALUE_FONT * fontScale;

  const top = valueFont + 4;
  const bottom = labelFont + 4;
  const naturalHeight = top + 40 + bottom;
  const height =
    viewBoxH > 0 ? Math.max(viewBoxH, top + 12 + bottom) : Math.max(naturalHeight, minHeight);
  const plotH = height - top - bottom;
  const plotW = 100 - LEFT - RIGHT;
  const slot = plotW / Math.max(data.length, 1);
  const barW = Math.min(slot * 0.5, 24);
  const yOf = (value: number) => top + plotH - (value / niceMax) * plotH;

  return (
    <div ref={ref} style={{ width: '100%', height: '100%' }}>
      <svg
        viewBox={`0 0 100 ${height}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="กราฟแท่งแนวตั้งเปรียบเทียบ"
      >
      {ticks.map((tick) => {
        const y = yOf(tick);
        return (
          <g key={tick}>
            <line
              x1={LEFT}
              y1={y}
              x2={100 - RIGHT}
              y2={y}
              stroke={tick === 0 ? BASELINE : GRID}
              strokeWidth={0.25}
            />
            <text x={LEFT - 1.6} y={y + axisFont * 0.36} textAnchor="end" fontSize={axisFont} fill="#6B7280">
              {formatValue(tick)}
            </text>
          </g>
        );
      })}

      {data.map((row, index) => {
        const value = values[index];
        const cx = LEFT + slot * (index + 0.5);
        const h = Math.max((value / niceMax) * plotH, 0.5);
        const y = top + plotH - h;

        return (
          <g key={`${row.name}-${index}`}>
            <path
              d={columnPath(cx - barW / 2, y, barW, h, RADIUS)}
              fill={index === 0 ? color : `${color}66`}
            />
            <text
              x={cx}
              y={y - 1.6}
              textAnchor="middle"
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
            <text
              x={cx}
              y={top + plotH + labelFont + 1.8}
              textAnchor="middle"
              fontSize={labelFont}
              fill="#374151"
            >
              {row.name}
            </text>
          </g>
        );
      })}
      </svg>
    </div>
  );
}

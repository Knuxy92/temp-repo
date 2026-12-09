import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { axisProps, COLORS } from './theme';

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
  height?: number;
  categoryLabel?: string;
  valueLabel?: string;
}

const AXIS_INK = '#374151';
const VALUE_INK = '#111827';
const GRID = '#D5DAE2';
const MEDIAN_COLOR = COLORS[4];
const CAP_W = 46;
const DOT_R = 4;
const LABEL_FONT = 13;

function computeScale(stats: BoxStats) {
  const spread = Math.max(4, stats.highFence - stats.lowFence);
  const pad = Math.max(1, Math.ceil(spread * 0.15));
  let step = Math.max(1, Math.ceil((spread + pad * 2) / 4));
  let min = Math.floor((stats.lowFence - pad) / step) * step;

  while (min + step * 4 < stats.highFence) {
    step += 1;
    min = Math.floor((stats.lowFence - pad) / step) * step;
  }

  return {
    min,
    max: min + step * 4,
    step,
    ticks: [0, step, step * 2, step * 3, step * 4],
  };
}

function splitOutliers(stats: BoxStats, domainMin: number, domainMax: number) {
  const inside: number[] = [];
  const above: number[] = [];
  const below: number[] = [];

  for (const value of stats.outliers ?? []) {
    if (value > domainMax) above.push(value);
    else if (value < domainMin) below.push(value);
    else inside.push(value);
  }

  return { inside, above: above.sort((a, b) => a - b), below: below.sort((a, b) => b - a) };
}

function BoxShape(props: Record<string, unknown>) {
  const { x, y, width, height, stats, color, domainMin, domainMax, inside, above, below } = props as {
    x: number;
    y: number;
    width: number;
    height: number;
    stats: BoxStats;
    color: string;
    domainMin: number;
    domainMax: number;
    inside: number[];
    above: number[];
    below: number[];
  };

  if (!width || !height) return null;

  const span = domainMax - domainMin;
  const scale = (value: number) => y + ((domainMax - value) / span) * height;
  const centerX = x + width / 2;
  const boxWidth = Math.max(120, Math.min(width * 0.55, 230));
  const left = centerX - boxWidth / 2;
  const right = centerX + boxWidth / 2;

  const yHigh = scale(stats.highFence);
  const yQ3 = scale(stats.q3);
  const yMed = scale(stats.median);
  const yQ1 = scale(stats.q1);
  const yLow = scale(stats.lowFence);

  return (
    <g>
      <line x1={centerX} y1={yHigh} x2={centerX} y2={yQ3} stroke={color} strokeWidth={1.6} />
      <line x1={centerX} y1={yQ1} x2={centerX} y2={yLow} stroke={color} strokeWidth={1.6} />
      <line x1={centerX - CAP_W / 2} y1={yHigh} x2={centerX + CAP_W / 2} y2={yHigh} stroke={color} strokeWidth={1.6} />
      <line x1={centerX - CAP_W / 2} y1={yLow} x2={centerX + CAP_W / 2} y2={yLow} stroke={color} strokeWidth={1.6} />
      <rect
        x={left}
        y={yQ3}
        width={boxWidth}
        height={Math.max(1, yQ1 - yQ3)}
        fill={`${color}26`}
        stroke={color}
        strokeWidth={1.8}
        rx={2}
      />
      <line x1={left} y1={yMed} x2={right} y2={yMed} stroke={MEDIAN_COLOR} strokeWidth={3.2} />

      <text x={right + 10} y={yHigh + 4} fill={VALUE_INK} fontSize={LABEL_FONT}>
        {stats.highFence}
      </text>
      <text x={right + 10} y={yQ3 + 4} fill={AXIS_INK} fontSize={LABEL_FONT}>
        Q3 {stats.q3}
      </text>
      <text x={right + 10} y={yMed + 4} fill={MEDIAN_COLOR} fontSize={LABEL_FONT} fontWeight={700}>
        มัธยฐาน {stats.median}
      </text>
      <text x={right + 10} y={yQ1 + 4} fill={AXIS_INK} fontSize={LABEL_FONT}>
        Q1 {stats.q1}
      </text>
      <text x={right + 10} y={yLow + 4} fill={VALUE_INK} fontSize={LABEL_FONT}>
        {stats.lowFence}
      </text>

      {inside.map((value) => (
        <g key={value}>
          <circle cx={centerX} cy={scale(value)} r={DOT_R} fill="#fff" stroke={MEDIAN_COLOR} strokeWidth={1.8} />
          <text x={centerX + DOT_R + 8} y={scale(value) + 4} fill={MEDIAN_COLOR} fontSize={LABEL_FONT - 1}>
            {value}
          </text>
        </g>
      ))}

      {above.length > 0 && (
        <g>
          <path
            d={`M ${centerX - 6} ${y + 15} L ${centerX} ${y + 4} L ${centerX + 6} ${y + 15}`}
            fill="none"
            stroke={MEDIAN_COLOR}
            strokeWidth={2}
          />
          <text x={centerX + 12} y={y + 15} fill={MEDIAN_COLOR} fontSize={LABEL_FONT - 1}>
            {above.join(', ')}
          </text>
        </g>
      )}

      {below.length > 0 && (
        <g>
          <path
            d={`M ${centerX - 6} ${y + height - 15} L ${centerX} ${y + height - 4} L ${centerX + 6} ${y + height - 15}`}
            fill="none"
            stroke={MEDIAN_COLOR}
            strokeWidth={2}
          />
          <text x={centerX + 12} y={y + height - 6} fill={MEDIAN_COLOR} fontSize={LABEL_FONT - 1}>
            {below.join(', ')}
          </text>
        </g>
      )}
    </g>
  );
}

function BoxTooltip(props: Record<string, unknown>) {
  const { active, stats, color } = props as { active?: boolean; stats: BoxStats; color: string };
  if (!active) return null;

  const rows: Array<[string, number, string]> = [
    ['บนสุด', stats.highFence, VALUE_INK],
    ['Q3', stats.q3, AXIS_INK],
    ['มัธยฐาน', stats.median, MEDIAN_COLOR],
    ['Q1', stats.q1, AXIS_INK],
    ['ล่างสุด', stats.lowFence, VALUE_INK],
  ];

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #C9D0DA',
        borderRadius: 8,
        padding: '9px 13px',
        fontSize: '1.3cqw',
        minWidth: 140,
        boxShadow: '0 4px 14px rgba(17,24,39,.10)',
        color: VALUE_INK,
      }}
    >
      {rows.map(([label, value, tone]) => (
        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 18, lineHeight: 1.65 }}>
          <span style={{ color: AXIS_INK }}>{label}</span>
          <b style={{ color: tone }}>{value}</b>
        </div>
      ))}
    </div>
  );
}

export default function BoxSeries({
  stats,
  color = COLORS[0],
  height = 330,
  categoryLabel = 'จำนวนสินค้าต่อรายการ',
  valueLabel = 'ชิ้น',
}: Props) {
  const { min, max, ticks } = computeScale(stats);
  const { inside, above, below } = splitOutliers(stats, min, max);

  const data = [{ name: categoryLabel, span: max - min }];

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 20, right: 90, bottom: 30, left: 8 }} barCategoryGap="45%">
        <CartesianGrid strokeDasharray="4 4" stroke={GRID} vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fill: AXIS_INK, fontSize: '1.3cqw' }}
          stroke={GRID}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[0, max - min]}
          ticks={ticks}
          tick={{ fill: AXIS_INK, fontSize: '1.3cqw' }}
          stroke={GRID}
          axisLine={false}
          tickLine={false}
          width={54}
          tickFormatter={(value) => String(Math.round(Number(value) + min))}
          label={{
            value: valueLabel,
            angle: -90,
            position: 'insideLeft',
            offset: 4,
            fill: AXIS_INK,
            fontSize: '1.3cqw',
          }}
        />
        <Tooltip content={<BoxTooltip stats={stats} color={color} />} cursor={false} />
        <Bar
          dataKey="span"
          fill="transparent"
          isAnimationActive={false}
          activeBar={false}
          shape={(shapeProps: unknown) => (
            <BoxShape
              {...(shapeProps as Record<string, unknown>)}
              stats={stats}
              color={color}
              domainMin={min}
              domainMax={max}
              inside={inside}
              above={above}
              below={below}
            />
          )}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
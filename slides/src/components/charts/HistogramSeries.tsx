import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { axisProps, COLORS, tooltipProps } from './theme';

type Datum = { bin: number; count: number; x0?: number; x1?: number };

interface Props {
  data: Datum[];
  mean: number;
  color?: string;
  digits?: number;
}

function formatMean(mean: number, digits: number) {
  return mean.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function binHoldingMean(data: Datum[], mean: number) {
  const holding = data.find((row) => row.x0 !== undefined && row.x1 !== undefined && mean >= row.x0 && mean < row.x1);
  if (holding) return holding;

  return data.reduce((best, row) => (Math.abs(row.bin - mean) < Math.abs(best.bin - mean) ? row : best), data[0]);
}

function meanLabel(value: string) {
  return (props: unknown) => {
    const { viewBox } = props as { viewBox?: { x: number; y: number; width: number } };
    if (!viewBox) return null;

    const anchorRight = viewBox.x + viewBox.width > 0 && viewBox.x > viewBox.width * 0.6;
    const x = anchorRight ? viewBox.x - 6 : viewBox.x + 6;

    return (
      <text
        x={x}
        y={viewBox.y + 13}
        textAnchor={anchorRight ? 'end' : 'start'}
        fill={COLORS[4]}
        fontSize="1.3cqw"
      >
        {value}
      </text>
    );
  };
}

export default function HistogramSeries({ data, mean, color = COLORS[0], digits = 0 }: Props) {
  const marker = binHoldingMean(data, mean);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 22, right: 16, bottom: 4, left: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
        <XAxis dataKey="bin" {...axisProps} />
        <YAxis {...axisProps} />
        <Tooltip {...tooltipProps} />
        <ReferenceLine
          x={marker.bin}
          stroke={COLORS[4]}
          strokeDasharray="5 4"
          label={meanLabel(`เฉลี่ย ≈${formatMean(mean, digits)}`)}
        />
        <Bar dataKey="count" radius={[3, 3, 0, 0]} isAnimationActive={false}>
          {data.map((_, i) => (
            <Cell key={i} fill={i === data.length - 1 ? color : `${color}99`} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

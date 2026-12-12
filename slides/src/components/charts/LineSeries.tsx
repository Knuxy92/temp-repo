import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { axisProps, COLORS, tooltipProps } from './theme';

type Datum = { label: string; sum: number; count?: number };

interface Props {
  data: Datum[];
  valueKey?: 'sum' | 'count';
  color?: string;
  axisLabel?: string;
}

const SERIES_META: Record<string, { label: string }> = {
  sum: { label: 'ยอดรวมรายเดือน' },
  rolling: { label: 'เคลื่อนที่ 3 เดือน' },
};

export default function LineSeries({
  data,
  valueKey = 'sum',
  color = COLORS[0],
  axisLabel = 'ยอดรวม (บาท)',
}: Props) {
  const rolling = data.map((_, i) => {
    const window = data.slice(Math.max(0, i - 2), i + 1);
    return {
      ...data[i],
      rolling: window.reduce((s, d) => s + d[valueKey], 0) / window.length,
    };
  });

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rolling} margin={{ top: 34, right: 20, bottom: 26, left: 12 }}>
        <CartesianGrid strokeDasharray="2 4" stroke="#F1F3F7" vertical={false} />
        <XAxis
          dataKey="label"
          {...axisProps}
          tickLine={false}
          label={{
            value: 'เดือน',
            position: 'insideBottom',
            offset: -16,
            fill: '#6B7280',
            fontSize: '1.3cqw',
          }}
        />
        <YAxis
          {...axisProps}
          tickLine={false}
          label={{
            value: axisLabel,
            angle: 0,
            position: 'insideTopLeft',
            offset: -34,
            fill: '#6B7280',
            fontSize: '1.3cqw',
            textAnchor: 'start',
          }}
        />
        <Tooltip {...tooltipProps} />
        <Legend
          verticalAlign="top"
          align="right"
          height={30}
          formatter={(value) => SERIES_META[value]?.label ?? value}
          wrapperStyle={{ fontSize: '1.3cqw', paddingBottom: 8 }}
        />
        <Line
          type="linear"
          dataKey={valueKey}
          name={valueKey}
          stroke={color}
          strokeWidth={2.5}
          dot={{ r: 3.5, strokeWidth: 0, fill: color }}
          activeDot={{ r: 5.5 }}
        />
        <Line
          type="monotone"
          dataKey="rolling"
          name="rolling"
          stroke={COLORS[1]}
          strokeWidth={2}
          strokeDasharray="6 4"
          dot={false}
          activeDot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
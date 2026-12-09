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

type Datum = { date: string; sum: number; count: number };

interface Props {
  data: Datum[];
  window?: number;
}

const THAI_MONTHS = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

const shortDate = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${THAI_MONTHS[month - 1]} ${String(year).slice(2)}`;
};

const monthTick = (iso: string) => {
  const [, month] = iso.split('-').map(Number);
  return THAI_MONTHS[month - 1];
};

export default function TrendSeries({ data, window = 7 }: Props) {
  const rows = data.map((row, index) => {
    const slice = data.slice(Math.max(0, index - window + 1), index + 1);
    return {
      ...row,
      rolling: slice.reduce((sum, item) => sum + item.sum, 0) / slice.length,
    };
  });

  const monthTicks: string[] = [];
  let seen = '';
  for (const row of data) {
    const month = row.date.slice(0, 7);
    if (month !== seen) {
      monthTicks.push(row.date);
      seen = month;
    }
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={{ top: 30, right: 18, bottom: 20, left: 10 }}>
        <CartesianGrid strokeDasharray="2 4" stroke="#F1F3F7" vertical={false} />
        <XAxis
          dataKey="date"
          {...axisProps}
          tickLine={false}
          interval={0}
          ticks={monthTicks}
          tickFormatter={monthTick}
        />
        <YAxis
          {...axisProps}
          tickLine={false}
          tickFormatter={(value) => Number(value).toLocaleString('en-US')}
          label={{
            value: 'ยอดขายรวมต่อวัน',
            angle: 0,
            position: 'insideTopLeft',
            offset: -22,
            fill: '#6B7280',
            fontSize: '1.3cqw',
            textAnchor: 'start',
          }}
        />
        <Tooltip
          {...tooltipProps}
          formatter={(value, name) => [
            Number(value).toLocaleString('en-US', { maximumFractionDigits: 0 }),
            name,
          ]}
          labelFormatter={(iso) => shortDate(String(iso))}
        />
        <Legend
          verticalAlign="top"
          align="right"
          height={26}
          wrapperStyle={{ fontSize: '1.3cqw', paddingBottom: 6 }}
        />
        <Line
          type="monotone"
          dataKey="sum"
          name="ยอดขายวันนั้น"
          stroke={COLORS[0]}
          strokeWidth={1.2}
          strokeOpacity={0.35}
          dot={false}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="rolling"
          name="เฉลี่ยเคลื่อนที่ 7 วัน"
          stroke={COLORS[4]}
          strokeWidth={2.4}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

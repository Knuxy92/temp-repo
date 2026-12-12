import ColumnSeries from './ColumnSeries';
import { COLORS } from './theme';

type Datum = { name: string; sum: number; mean: number };

interface Props {
  data: Datum[];
  sumLabel?: string;
  meanLabel?: string;
  fontScale?: number;
  minHeight?: number;
}

export default function CategoryPair({
  data,
  sumLabel = 'ยอดรวม (บาท)',
  meanLabel = 'เฉลี่ยต่อบิล (บาท)',
  fontScale = 1.3,
  minHeight = 74,
}: Props) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 16,
        width: '100%',
        height: '100%',
        minHeight: 0,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, minWidth: 0 }}>
        <span style={{ fontSize: '1.3cqw', color: '#6B7280', paddingLeft: 8, flex: '0 0 auto' }}>{sumLabel}</span>
        <div style={{ flex: 1, minHeight: 0 }}>
          <ColumnSeries data={data} valueKey="sum" fontScale={fontScale} minHeight={minHeight} color={COLORS[0]} />
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, minWidth: 0 }}>
        <span style={{ fontSize: '1.3cqw', color: '#6B7280', paddingLeft: 8, flex: '0 0 auto' }}>{meanLabel}</span>
        <div style={{ flex: 1, minHeight: 0 }}>
          <ColumnSeries data={data} valueKey="mean" fontScale={fontScale} minHeight={minHeight} color={COLORS[1]} />
        </div>
      </div>
    </div>
  );
}

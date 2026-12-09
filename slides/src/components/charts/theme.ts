// COLORS ต้องเป็น hex เพราะ BarSeries และ ColumnSeries ต่อ alpha ท้ายค่า เช่น `${color}66`
export const COLORS = ['#2F5BFF', '#F08A00', '#0E9F8E', '#7B3FF2', '#E5484D'];

export const axisProps = {
  tick: { fill: 'var(--color-mut)', fontSize: '1.3cqw' },
  stroke: 'var(--color-ln)',
} as const;

export const tooltipProps = {
  contentStyle: {
    borderRadius: 8,
    border: '1px solid var(--color-ln)',
    fontSize: '1.3cqw',
    fontFamily: 'inherit',
  },
  labelStyle: { fontWeight: 600 },
} as const;
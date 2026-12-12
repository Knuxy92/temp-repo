interface Props {
  labels: string[];
  matrix: number[][];
}

const ROW_LABELS: Record<string, string> = {
  'ราคาต่อหน่วย': 'ราคา/หน่วย',
  'จำนวนชิ้น': 'จำนวนชิ้น',
  'ภาษี 5%': 'ภาษี',
  'ยอดรวม': 'ยอดรวม',
  'ต้นทุนสินค้า': 'ต้นทุน',
  'กำไรขั้นต้น': 'กำไรขั้นต้น',
  'คะแนนความพึงพอใจ': 'คะแนน',
};

const cellColor = (v: number) => {
  if (v >= 0.5) return '#2F5BFF';
  if (v >= 0.2) return '#7B9BFF';
  if (v > -0.2) return '#EEF0F4';
  if (v > -0.5) return '#F5A3A6';
  return '#E5484D';
};

const LEGEND_H = 12;
const HEADER_H = 11;

const GLYPH = 0.62;
const CELL_PAD = 1.6;
const GUTTER_PAD = 2.5;
const MAX_FONT = 4.2;
const MIN_FONT = 2.4;

const SCALE_STOPS = [
  { at: 0, color: '#E5484D' },
  { at: 0.25, color: '#F5A3A6' },
  { at: 0.5, color: '#EEF0F4' },
  { at: 0.75, color: '#7B9BFF' },
  { at: 1, color: '#2F5BFF' },
];

function solveLabelFont(labels: string[], longest: number) {
  const n = labels.length;
  const widest = (100 - GUTTER_PAD - n * CELL_PAD) / (n + 1);
  const fitted = widest / (longest * GLYPH);
  return Math.max(MIN_FONT, Math.min(MAX_FONT, fitted));
}

export default function Heatmap({ labels, matrix }: Props) {
  const n = labels.length;
  const label = (key: string) => ROW_LABELS[key] ?? key;

  const longest = Math.max(...labels.map((key) => label(key).length));
  const labelFont = solveLabelFont(labels, longest);
  const gutter = longest * labelFont * GLYPH + GUTTER_PAD;

  const gridX = gutter;
  const gridW = 100 - gutter;
  const cell = gridW / n;
  const gridH = cell * n;
  const totalH = gridH + HEADER_H + LEGEND_H;
  const legendY = gridH + LEGEND_H - 2.5;
  const legendH = 2.4;

  return (
    <svg
      viewBox={`0 ${-HEADER_H} 100 ${totalH}`}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="แผนภาพความร้อนของสหสัมพันธ์"
    >
      <defs>
        <linearGradient id="corr-scale" x1="0%" y1="0%" x2="100%" y2="0%">
          {SCALE_STOPS.map((stop) => (
            <stop key={stop.at} offset={`${stop.at * 100}%`} stopColor={stop.color} />
          ))}
        </linearGradient>
      </defs>

      {labels.map((key, j) => (
        <text
          key={`h-${key}`}
          x={gridX + j * cell + cell / 2}
          y={-3.5}
          textAnchor="middle"
          fontSize={labelFont}
          fill="#6B7280"
          style={{ fontFamily: 'inherit' }}
        >
          {label(key)}
        </text>
      ))}

      {matrix.map((row, i) =>
        row.map((value, j) => (
          <g key={`${i}-${j}`}>
            <rect
              x={gridX + j * cell}
              y={i * cell}
              width={cell}
              height={cell}
              fill={cellColor(value)}
              stroke="#FFFFFF"
              strokeWidth={0.6}
            />
            <text
              x={gridX + j * cell + cell / 2}
              y={i * cell + cell / 2 + 1.2}
              textAnchor="middle"
              fontSize={cell * 0.28}
              fill={Math.abs(value) > 0.5 ? '#FFFFFF' : '#14171F'}
              style={{ fontFamily: 'inherit' }}
            >
              {value.toFixed(2)}
            </text>
          </g>
        )),
      )}

      {labels.map((key, i) => (
        <text
          key={`v-${key}`}
          x={gridX - 2}
          y={i * cell + cell / 2 + 1.2}
          textAnchor="end"
          fontSize={labelFont}
          fill="#6B7280"
          style={{ fontFamily: 'inherit' }}
        >
          {label(key)}
        </text>
      ))}

      <rect x={gridX} y={legendY} width={gridW} height={legendH} fill={`url(#corr-scale)`} rx={0.8} />
      <text x={gridX - 2} y={legendY + legendH - 0.4} textAnchor="end" fontSize={labelFont - 0.4} fill="#6B7280">
        −1
      </text>
      <text x={gridX + gridW + 2} y={legendY + legendH - 0.4} textAnchor="start" fontSize={labelFont - 0.4} fill="#6B7280">
        +1
      </text>
      <text x={gridX + gridW / 2} y={legendY + legendH - 0.4} textAnchor="middle" fontSize={labelFont - 0.4} fill="#6B7280">
        0
      </text>
    </svg>
  );
}

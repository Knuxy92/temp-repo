import { useRef } from 'react';

// ใช้ความสูงธรรมชาติของกราฟ ไม่ขยายตามความสูงของกล่อง
// ค่า 0 ทำให้ผู้เรียกใช้ fallback ไปความสูงธรรมชาติ/ความสูงขั้นต่ำ
export default function useViewBoxHeight() {
  const ref = useRef<HTMLDivElement>(null);

  return { ref, viewBoxH: 0 };
}

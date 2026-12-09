import { useEffect, useRef, useState } from 'react';

// คืนความสูงของ viewBox ที่ทำให้ SVG กว้าง 100 หน่วย มีสัดส่วนเท่ากับกล่องจริง
// ค่าเริ่มต้นคือ 0 หมายถึงยังวัดไม่ได้ ผู้เรียกใช้ควรวาดต่อเมื่อค่ามากกว่า 0
export default function useViewBoxHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [viewBoxH, setViewBoxH] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) setViewBoxH((100 / width) * height);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, viewBoxH };
}

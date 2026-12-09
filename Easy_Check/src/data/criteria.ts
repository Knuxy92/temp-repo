export type CriterionRow = {
  id: string;
  label: string;
  score?: number;
  note?: string;
  href?: string;
  disableherf?: boolean;
};

export type Subsection = {
  id: string;
  title: string;
  score: number;
  rows: CriterionRow[];
};

export type Section = {
  id: string;
  title: string;
  score: number;
  intro?: string;
  subsections: Subsection[];
  rows?: CriterionRow[];
};

export const FALLBACK_HREF = "#idx";

export function rowHref(row: CriterionRow): string {
  return row.href ?? FALLBACK_HREF;
}

export const sections: Section[] = [
  {
    id: "sec-1",
    title: "1. การเตรียมและจัดการข้อมูล",
    score: 18,
    subsections: [
      {
        id: "sec-1-1",
        title: "1.1 ความครบถ้วนของข้อมูล (Completeness)",
        score: 7,
        rows: [
          {
            id: "r-1-1-1",
            label: "1.1.1 โครงสร้าง/คอลัมน์ครบ ตรงสคีมา/โจทย์ (มี primary key)",
            href: "/notebook/1#1-1-1",
          },
          {
            id: "r-1-1-2",
            label: "1.1.2 ชนิดข้อมูลถูกต้อง (int/float/date/category)",
            href: "/notebook/1#1-1-2",
          },
          {
            id: "r-1-1-3",
            label:
              "1.1.3 หน่วย/โดเมนค่า ถูกต้องและสอดคล้อง (เช่น °C, THB) มีการ standardized",
            href: "/notebook/1#1-1-3",
          },
          {
            id: "r-1-1-4",
            label:
              "1.1.4 Missing key fields ต่ำ และระบุเหตุผล/ผลกระทบ (≤ 1% สำหรับคีย์, ≤ 5% สำหรับฟีเจอร์สำคัญ)",
            href: "/notebook/1#1-1-4",
          },
          {
            id: "r-1-1-5",
            label:
              "1.1.5 จัดการข้อมูลซ้ำ (Duplicates) บนคีย์หลัก/คีย์เชิงธุรกิจ พร้อมรายงานอัตราก่อน–หลัง",
            href: "/notebook/1#1-1-5",
          },
          {
            id: "r-1-1-6",
            label:
              "1.1.6 ความสัมพันธ์ข้ามตาราง (Referential Integrity) ผ่าน (FK match rate ≥ 99%) และมีร่องรอยที่สามารถตรวจสอบได้ พร้อมตัวอย่างค่าหน่วย/โดเมน",
            href: "/notebook/1#1-1-6",
          },
        ],
      },
      {
        id: "sec-1-2",
        title:
          "1.2 การทำความสะอาดข้อมูล การจัดการค่าว่าง/ผิดปกติ (Cleaning & Outliers)",
        score: 6,
        rows: [
          {
            id: "r-1-2-1",
            label:
              "1.2.1 กลยุทธ์จัดการ Missing ชัดเจน บอกจำนวนก่อน–หลังจัดการ แสดงผลกระทบต่อสถิติ",
            href: "/notebook/1#1-2-1",
          },
          {
            id: "r-1-2-2",
            label:
              "1.2.2 ตรวจ-จัดการ Outliers อย่างถูกวิธี (IQR/Z-score/ธุรกิจ) บอกเหตุผลในการจัดการ บอกจำนวนก่อน–หลังจัดการ",
            href: "/notebook/1#1-2-2",
          },
          {
            id: "r-1-2-3",
            label:
              "1.2.3 มีมาตรฐานในการจัดการรูปแบบข้อมูล เช่น normalization/standardization ที่จำเป็น การ encode หมวดหมู่ หรือการแปลงรูปแบบวันที่ เวลา",
            href: "/notebook/1#1-2-3",
          },
          {
            id: "r-1-2-4",
            label:
              "1.2.4 ความสอดคล้องของจำนวนก่อนและหลังทำความสะอาด พร้อมร่องรอยที่สามารถตรวจสอบได้",
            href: "/notebook/1#1-2-4",
          },
        ],
      },
      {
        id: "sec-1-3",
        title: "1.3 Data Dictionary / Steps",
        score: 5,
        rows: [
          {
            id: "r-1-3-1",
            label:
              "1.3.1 Data Dictionary ครบถ้วน: ชื่อฟิลด์, คำอธิบาย, type, หน่วย/โดเมน, ตัวอย่างค่า",
            href: "/notebook/1#1-3-1",
          },
          {
            id: "r-1-3-2",
            label:
              "1.3.2 Pipeline/Steps ทำซ้ำได้: ลำดับขั้น, ชื่อสคริปต์/โน้ตบุ๊ก, คำสั่งรัน, dependency/เวอร์ชัน",
            href: "/notebook/1#1-3-2",
          },
          {
            id: "r-1-3-3",
            label:
              "1.3.3 ส่งออกไฟล์ในรูปแบบมาตรฐาน: รูปแบบเปิดได้ (CSV/Parquet/Excel), โครงสร้างโฟลเดอร์ชัด, ไฟล์ตัวอย่างเล็กสำหรับทดสอบเร็ว",
            href: "/notebook/1#1-3-3",
          },
        ],
      },
    ],
  },
  {
    id: "sec-2",
    title: "2. การสำรวจข้อมูล",
    score: 18,
    subsections: [
      {
        id: "sec-2-1",
        title: "2.1 การใช้สถิติเบื้องต้น (Central tendency, Dispersion)",
        score: 8,
        rows: [
          {
            id: "r-2-1-1",
            label:
              "2.1.1 แสดงภาพรวมชุดข้อมูล: shape, ชนิดตัวแปร (num/cat/date) ชัดเจน",
            href: "/notebook/2#2-1-1",
          },
          {
            id: "r-2-1-2",
            label:
              "2.1.2 สถิติสรุปตัวเลข: mean/median/std/IQR/min-max สำหรับตัวแปรสำคัญ",
            href: "/notebook/2#2-1-2",
          },
          {
            id: "r-2-1-3",
            label:
              "2.1.3 การกระจาย: histogram/boxplot อย่างน้อย 2 ตัวแปรที่เกี่ยวกับโจทย์",
            href: "/notebook/2#2-1-3",
          },
          {
            id: "r-2-1-4",
            label: "2.1.4 สมดุลคลาส/สัดส่วนหมวด (ถ้ามี label/หมวดหมู่)",
            href: "/notebook/2#2-1-4",
          },
        ],
      },
      {
        id: "sec-2-2",
        title: "2.2 การค้นหาแนวโน้ม/ความสัมพันธ์ (Trends / Correlation)",
        score: 5,
        rows: [
          {
            id: "r-2-2-1",
            label: "2.2.1 แนวโน้มเวลา (ถ้ามี): line/seasonality/rolling mean",
            href: "/notebook/2#2-2-1",
          },
          {
            id: "r-2-2-2",
            label:
              "2.2.2 ความสัมพันธ์เชิงตัวเลข: heatmap/คู่ตัวแปรสำคัญ + วิเคราะห์ทิศทาง/ความแรง",
            href: "/notebook/2#2-2-2",
          },
          {
            id: "r-2-2-3",
            label:
              "2.2.3 เปรียบเทียบข้ามกลุ่ม: bar/box/violin แยกกลุ่มสำคัญ (เช่น ภูมิภาค/แผนก/ช่องทาง)",
            href: "/notebook/2#2-2-3",
          },
          {
            id: "r-2-2-4",
            label:
              "2.2.4 ปฏิสัมพันธ์/เงื่อนไข: facet หรือการแบ่งชั้น (เช่น เพศ×ช่วงอายุ) ที่ตอบโจทย์",
            href: "/notebook/2#2-2-4",
          },
        ],
      },
      {
        id: "sec-2-3",
        title:
          "2.3 การตรวจจับและอธิบายค่าวิพากษ์ (Outliers / Missing patterns)",
        score: 3,
        rows: [
          {
            id: "r-2-3-1",
            label:
              "2.3.1 ตรวจจับ outliers ด้วยเกณฑ์ชัด (IQR/Z-score/ธุรกิจ) + ชี้ตัวแปรที่กระทบ",
            href: "/notebook/2#2-3-1",
          },
          {
            id: "r-2-3-2",
            label:
              "2.3.2 รูปแบบการขาดหาย: %missing/column + visual แสดงการขาดร่วมกัน",
            href: "/notebook/2#2-3-2",
          },
          {
            id: "r-2-3-3",
            label:
              "2.3.3 วิธีจัดการ และระบุผลกระทบที่เกิดขึ้น (ลบ/Impute/แยกกลุ่ม)",
            href: "/notebook/2#2-3-3",
          },
        ],
      },
      {
        id: "sec-2-4",
        title:
          "2.4 การสรุป Insight ที่นำไปใช้ได้จริง (Business/Decision Insight)",
        score: 2,
        rows: [
          {
            id: "r-2-4-1",
            label:
              "2.4.1 สรุป 3–5 ข้อ ที่ตอบโจทย์และบอก “แล้วทำอะไรต่อ” (What-So what-Now what)",
            href: "/notebook/2#2-4-1",
          },
          {
            id: "r-2-4-2",
            label:
              "2.4.2 มีหลักฐานตัวเลขอ้างอิง/ตัวชี้วัด (เช่น mean±std, rate, Δ%) และข้อจำกัดอย่างน้อย 1 ข้อ",
            href: "/notebook/2#2-4-2",
          },
        ],
      },
    ],
  },
  {
    id: "sec-3",
    title: "3. การสื่อสารข้อมูลด้วยกราฟ ตาราง รูปแบบที่เหมาะสม นำเสนอข้อมูล",
    score: 20,
    subsections: [
      {
        id: "sec-3-1",
        title: "3.1 เลือกวิธีนำเสนอเหมาะสม",
        score: 6,
        rows: [
          {
            id: "r-3-1-1",
            label:
              "3.1.1 เลือกชนิดกราฟในรูปแบบที่ตรงกับ “วัตถุประสงค์”: เปรียบเทียบ / กระจาย / ความสัมพันธ์ / สัดส่วน / อนุกรมเวลา",
            href: "/notebook/3#3-1-1",
          },
          {
            id: "r-3-1-2",
            label:
              "3.1.2 เลือกชนิดกราฟในรูปแบบที่สอดคล้องกับ “ชนิดข้อมูล”\n- จำนวนต่อหมวด (category) → bar/stacked bar (เลี่ยง pie หลายชิ้น)\n- การกระจาย (num) → histogram/box/violin\n- ความสัมพันธ์ (num↔num) → scatter/line + trend",
            href: "/notebook/3#3-1-2",
          },
          {
            id: "r-3-1-3",
            label:
              "3.1.3 การกระจาย: histogram/boxplot อย่างน้อย 2 ตัวแปรที่เกี่ยวกับโจทย์",
            href: "/notebook/3#3-1-3",
          },
          {
            id: "r-3-1-4",
            label:
              "3.1.4 ความถูกต้องของกราฟ ไม่ทำให้เข้าใจผิด: สเกลแกนถูกต้อง, ไม่ตัดแกนโดยไม่แจ้ง, สี/ขนาดไม่หลอกตา",
            href: "/notebook/3#3-1-4",
          },
        ],
      },
      {
        id: "sec-3-2",
        title: "3.2 ภาษาและการตีความผลเป็นภาษาธรรมดา",
        score: 5,
        rows: [
          {
            id: "r-3-2-1",
            label:
              "3.2.1 เขียนแบบ “What → So What → Now What” ใต้ภาพ/ตาราง\n- What: ภาพบอกอะไร (ตัวเลข/แนวโน้มที่เห็น)\n- So What: ความหมายต่อโจทย์/ผู้ใช้\n- Now What: ข้อเสนอการตัดสินใจ/ขั้นถัดไป",
            href: "/notebook/3#3-2-1",
          },
          {
            id: "r-3-2-2",
            label:
              "3.2.2 ใส่ตัวเลขอ้างอิงย่อ (เช่น Δ%, mean±std, P95) และระบุช่วงเวลา/ขอบเขต",
            href: "/notebook/3#3-2-2",
          },
          {
            id: "r-3-2-3",
            label:
              "3.2.3 ไม่สรุปเกินหลักฐาน และบอกข้อจำกัดสั้น ๆ (เช่น ขนาดตัวอย่าง/ฤดูกาล/ข้อมูลขาด)",
            href: "/notebook/3#3-2-3",
          },
          {
            id: "r-3-2-4",
            label: "3.2.4 ภาษาเรียบ ชัด ไม่ใช้ศัพท์เทคนิคหนาแน่นเกินจำเป็น",
            href: "/notebook/3#3-2-4",
          },
        ],
      },
      {
        id: "sec-3-3",
        title: "3.3 รายงาน/แดชบอร์ด: โครงสร้าง & การใช้งาน",
        score: 6,
        rows: [
          {
            id: "r-3-3-1",
            label:
              "3.3.1 โครงสร้าง: หน้าแรกเป็น Overview (KPI หลัก/สัญญาณสำคัญ) แล้วค่อย Drill-down รายละเอียด (Overview → Detail)",
            href: "/notebook/3#3-2-4",
            disableherf: true,
          },
          {
            id: "r-3-3-2",
            label:
              "3.3.2 การใช้งาน: มีตัวกรอง/ค้นหา/จัดเรียง; ปุ่มส่งออก (PDF/Excel/CSV) ที่ตำแหน่งคาดเดาได้",
            href: "/notebook/3#3-2-4",
            disableherf: true,
          },
          {
            id: "r-3-3-3",
            label:
              "3.3.3 การจัดวาง: เลย์เอาต์สม่ำเสมอ, ระยะห่างพอดี, สี/ฟอนต์อ่านง่าย (คอนทราสต์ผ่านเกณฑ์พื้นฐาน)",
            href: "/notebook/3#3-2-4",
            disableherf: true,
          },
          {
            id: "r-3-3-4",
            label:
              "3.3.4 เสถียรภาพ/ความลื่นไหล: เปลี่ยนตัวกรองแล้วอัปเดตเร็วพอเหมาะ (ไม่ค้าง), มีสถานะโหลด/ไม่มีข้อมูล/ผิดพลาดชัดเจน",
            href: "#EDIT_HERE",
            disableherf: true,
          },
        ],
      },
      {
        id: "sec-3-4",
        title: "3.4 ความถูกต้อง & ความสอดคล้องของตัวเลข",
        score: 3,
        rows: [
          {
            id: "r-3-4-1",
            label:
              "3.4.1 ตัวเลข “ตรงกัน” ระหว่างกราฟ–ตาราง–ข้อความ (ใช้แหล่งเดียวกัน, เวลาตัดข้อมูลเดียวกัน)",
            href: "#EDIT_HERE",
            disableherf: true,
          },
          {
            id: "r-3-4-2",
            label:
              "3.4.2 หน่วย/แกน/legend/annotation ครบ, การปัดทศนิยมสอดคล้องทั้งรายงาน",
            href: "#EDIT_HERE",
            disableherf: true,
          },
          {
            id: "r-3-4-3",
            label:
              "3.4.3 บันทึกที่มาข้อมูล/ช่วงเวลา/เวอร์ชัน (เช่น “ข้อมูลถึง: 2025-03-31 23:59”)",
            href: "#EDIT_HERE",
            disableherf: true,
          },
        ],
      },
    ],
  },
  {
    id: "sec-4",
    title: "4. การใช้งาน",
    score: 6,
    subsections: [
      {
        id: "sec-4-1",
        title: "4.1 เส้นทางใช้งาน & การนำทาง (Overview → Detail)",
        score: 2,
        rows: [
          {
            id: "r-4-1-1",
            label:
              "4.1.1 หน้าแรกสรุปภาพรวมชัด (KPI/ประเด็นสำคัญ) และมีปุ่ม/ลิงก์พาไปหน้ารายละเอียดตามลำดับตรรกะ",
            href: "#EDIT_HERE",
            disableherf: true,
          },
          {
            id: "r-4-1-2",
            label:
              "4.1.2 ปุ่ม/ตัวกรองวาง “ตรงที่คาดหวัง” ใช้ได้ใน ≤3 คลิกถึงคำตอบหลัก",
            href: "#EDIT_HERE",
            disableherf: true,
          },
          {
            id: "r-4-1-3",
            label: "4.1.3 มี breadcrumb/กลับหน้าก่อน/โฮม ได้โดยไม่หลงทาง",
            href: "#EDIT_HERE",
            disableherf: true,
          },
        ],
      },
      {
        id: "sec-4-2",
        title: "4.2 สถานะระบบ & การจัดการข้อผิดพลาด",
        score: 2,
        rows: [
          {
            id: "r-4-2-1",
            label:
              "4.2.1 แสดงสถานะ กำลังโหลด / ไม่มีข้อมูล / เกิดข้อผิดพลาด อย่างชัดเจน",
            href: "#EDIT_HERE",
            disableherf: true,
          },
          {
            id: "r-4-2-2",
            label:
              "4.2.2 ข้อความอธิบายเป็นภาษาธรรมดา พร้อม คำแนะนำแก้ไข/รีเซ็ต (เช่น เคลียร์ตัวกรอง/ลองใหม่)",
            href: "#EDIT_HERE",
            disableherf: true,
          },
          {
            id: "r-4-2-3",
            label:
              "4.2.3 เมื่อกรองแล้วไม่พบข้อมูล ระบบไม่ “ว่างเปล่าเงียบ” แต่มี empty-state บอกทางเลือกถัดไป",
            href: "#EDIT_HERE",
            disableherf: true,
          },
        ],
      },
      {
        id: "sec-4-3",
        title: "4.3 อ่านง่าย & เข้าถึงได้ (Accessibility & Readability)",
        score: 2,
        rows: [
          {
            id: "r-4-3-1",
            label:
              "4.3.1 ขนาดตัวอักษร และ คอนทราสต์ ผ่านเกณฑ์พื้นฐาน (อ่านได้บนหน้าจอทั่วไป)",
            href: "#EDIT_HERE",
            disableherf: true,
          },
          {
            id: "r-4-3-2",
            label:
              "4.3.2 ระยะห่าง/ลำดับสายตาชัด (หัวข้อ→เนื้อหา→ปุ่มกระทำ), มี ไมโครคอปปี้ ช่วยตีความกราฟ/ตาราง",
            href: "#EDIT_HERE",
            disableherf: true,
          },
          {
            id: "r-4-3-3",
            label:
              "4.3.3 องค์ประกอบสำคัญ (เช่น หน่วย/แกน/คำอธิบายตัวกรอง) อยู่ใกล้ของที่เกี่ยวข้อง ไม่ต้องเลื่อนหาไกล",
            href: "#EDIT_HERE",
            disableherf: true,
          },
        ],
      },
    ],
  },
  {
    id: "sec-5",
    title: "5. ประสิทธิภาพ (Performance)",
    score: 5,
    intro:
      "5 คะแนน โหลดแรกไวและการโต้ตอบเร็วสม่ำเสมอ พร้อมหลักฐานวัดเวลาและแนวทางออกแบบ รองรับชัดเจน\n3–4 คะแนน โดยรวมเร็ว ใช้งานลื่น แต่ยังมีช่วงหน่วงบางจังหวะหรือหลักฐานไม่ครบทุกมิติ\n1–2 คะแนน ใช้งานได้แต่ช้า/หน่วงชัดเจน และไม่มีแนวทางปรับปรุงที่ตรวจสอบได้\n0 คะแนน ช้าอย่างมีนัยสำคัญจนใช้งานติดขัด ไม่มีหลักฐานวัดเวลา/แนวทางรองรับ",
    subsections: [],
    rows: [],
  },
  {
    id: "sec-6",
    title: "6. สรุปสาระสำคัญผ่านสไลด์",
    score: 20,
    subsections: [
      {
        id: "sec-6-1",
        title:
          "6.1 โครงเรื่องชัด (Problem/Goal → Method → Findings → Recommendations)",
        score: 5,
        rows: [
          {
            id: "r-6-1-1",
            label: "6.1.1 ลำดับเรื่องครบ 4 ช่วง",
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-1-2",
            label: "6.1.2 แกนคำถามสอดคล้องกับวิธีและผล",
            disableherf: true,
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-1-3",
            label: "6.1.3 มีสรุปท้ายเชื่อมกลับโจทย์",
            disableherf: true,
            href: "#EDIT_HERE",
          },
        ],
      },
      {
        id: "sec-6-2",
        title: "6.2 หัวสไลด์สื่อสาร “หนึ่งประเด็นต่อสไลด์”",
        score: 2,
        rows: [
          {
            id: "r-6-2-1",
            label: "6.2.1 หัวข้อบอกข้อคิดหลัก (insight/ข้อสรุป)",
            disableherf: true,
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-2-2",
            label: "6.2.2 เนื้อหาไม่เกินประเด็นเดียว",
            disableherf: true,
            href: "#EDIT_HERE",
          },
        ],
      },
      {
        id: "sec-6-3",
        title: "6.3 มีหลักฐานบนสไลด์ (Evidence & Traceability)",
        score: 3,
        rows: [
          {
            id: "r-6-3-1",
            label: "6.3.1 ตัวเลข/ภาพหน้าจอ/ที่มาข้อมูลอยู่บนสไลด์",
            disableherf: true,
          },
          {
            id: "r-6-3-2",
            label: "6.3.2 ระบุช่วงข้อมูล/เวอร์ชันสั้น ๆ",
            disableherf: true,
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-3-3",
            label: "6.3.3 ตัวเลขอ้างอิงกับสไลด์อื่นตรงกัน",
            disableherf: true,
            href: "#EDIT_HERE",
          },
        ],
      },
      {
        id: "sec-6-4",
        title: "6.4 รูปแบบนำเสนอถูกชนิด (กราฟ/ตาราง/แผนภาพ)",
        score: 4,
        rows: [
          {
            id: "r-6-4-1",
            label: "6.4.1 เลือกชนิดตรงคำถาม/ชนิดข้อมูล",
            disableherf: true,
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-4-2",
            label: "6.4.2 มีแกน-หน่วย-legend/annotation ครบ",
            disableherf: true,
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-4-3",
            label: "6.4.3 สเกลไม่หลอกตา (ไม่ตัดแกนโดยไม่แจ้ง)",
            disableherf: true,
            href: "#EDIT_HERE",
          },
        ],
      },
      {
        id: "sec-6-5",
        title: "6.5 ข้อเสนอแนะต่อยอด (Actionable Recommendations)",
        score: 2,
        rows: [
          {
            id: "r-6-5-1",
            label: "6.5.1 ผูกกับข้อค้นพบชัดเจน",
            disableherf: true,
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-5-2",
            label: "6.5.2 ระบุเจ้าของงาน/ขอบเขตเวลา (อย่างน้อยคร่าว ๆ)",
            disableherf: true,
            href: "#EDIT_HERE",
          },
        ],
      },
      {
        id: "sec-6-6",
        title: "6.6 ภาษาและความกระชับ",
        score: 2,
        rows: [
          {
            id: "r-6-6-1",
            label: "6.6.1 ใช้ภาษาธรรมดา เข้าใจคนทั่วไป",
            disableherf: true,
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-6-2",
            label: "6.6.2 หัวข้อย่อยสั้น อ่านจบในไม่กี่วินาที",
            disableherf: true,
            href: "#EDIT_HERE",
          },
        ],
      },
      {
        id: "sec-6-7",
        title: "6.7 การออกแบบและการอ่านง่าย (Readability & Consistency)",
        score: 2,
        rows: [
          {
            id: "r-6-7-1",
            label: "6.7.1 ฟอนต์/คอนทราสต์/ระยะห่างอ่านง่าย",
            disableherf: true,
            href: "#EDIT_HERE",
          },
          {
            id: "r-6-7-2",
            label: "6.7.2 สไตล์เดียวกันทั้งชุด (สี/ขนาด/เลย์เอาต์)",
            disableherf: true,
            href: "#EDIT_HERE",
          },
        ],
      },
    ],
  },
  {
    id: "sec-7",
    title: "7. การนำเสนอและการตอบคำถาม",
    score: 10,
    subsections: [],
    rows: [
      {
        id: "r-7-1",
        label:
          "7.1 โครงเรื่องและความชัดเจน ปัญหา → แนวทาง → ผลลัพธ์/ประโยชน์ ครบ เข้าใจง่าย",
        note: "คะแนนเต็ม 4 คะแนน",
        disableherf: true,
      },
      {
        id: "r-7-2",
        label:
          "7.2 การบริหารเวลาและความกระชับ อยู่ในกรอบ 5–10 นาที เน้นสาระสำคัญ",
        note: "คะแนนเต็ม 2 คะแนน",
        disableherf: true,
      },
      {
        id: "r-7-3",
        label:
          "7.3 บุคลิกภาพและความมั่นใจ น้ำเสียงชัดเจน ปฏิสัมพันธ์ดี มืออาชีพ",
        note: "คะแนนเต็ม 2 คะแนน",
        disableherf: true,
      },
      {
        id: "r-7-4",
        label: "7.4 การตอบคำถาม (Q&A) ตอบถูกต้อง คล่อง เชื่อมโยงหลักฐาน",
        note: "คะแนนเต็ม 2 คะแนน",
        disableherf: true,
      },
    ],
  },
];

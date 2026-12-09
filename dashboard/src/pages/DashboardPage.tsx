import { useState } from "react";
import { Download } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  CorrelationHeatmap,
  GroupStatChart,
  HourlySalesChart,
  QualityAuditChart,
  SalesHistogramChart,
  VariableBoxChart,
} from "@/components/charts/Charts";
import { ChartSkeleton, StatCardSkeleton } from "@/components/LoadingSkeletons";
import { StatCard } from "@/components/StatCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useOverview } from "@/hooks/useOverview";
import { MONEY_UNIT, RAW_CSV_NAME } from "@/lib/config";
import { exportOverviewPdf, captureElement } from "@/lib/export";
import { formatBytes, formatNumber } from "@/lib/format";

const PDF_FILENAME = "supermarket-sales-overview.pdf";

function DashboardSkeleton() {
  return (
    <div
      className="flex flex-col gap-5"
      role="status"
      aria-label="กำลังโหลดภาพรวมข้อมูล"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <ChartSkeleton />
        <ChartSkeleton />
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
      <span className="sr-only">กำลังโหลดภาพรวมข้อมูล</span>
    </div>
  );
}

export function DashboardPage() {
  const { overview, meta, loading, error } = useOverview();
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  async function handleExportPdf() {
    if (exporting || !overview) return;

    setExporting(true);
    setExportStatus(null);
    try {
      const main = document.querySelector<HTMLElement>("main#main-content");
      if (!main) throw new Error("ไม่พบพื้นที่เนื้อหาสำหรับ export");

      await exportOverviewPdf(PDF_FILENAME, {
        title: "",
        ...(await captureElement(main)),
      });
      setExportStatus({ kind: "ok", text: `บันทึกไฟล์ ${PDF_FILENAME} แล้ว` });
    } catch (exportError) {
      setExportStatus({
        kind: "error",
        text:
          exportError instanceof Error
            ? exportError.message
            : "ส่งออกไม่สำเร็จ กรุณาลองอีกครั้ง",
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <AppShell
      title="ภาพรวมยอดขายและพฤติกรรมลูกค้า"
      description="สรุปยอดขาย จำนวนชิ้น และคุณภาพข้อมูลจากใบเสร็จซูเปอร์มาร์เก็ตหลังตรวจสอบและทำความสะอาดแล้ว ใช้ประกอบการวางแผนสินค้าและกำลังคน"
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportPdf}
          disabled={loading || exporting || !overview}
          aria-busy={exporting}
          className="gap-1.5"
        >
          <Download className="size-4" aria-hidden="true" />
          {exporting ? "กำลังเตรียมไฟล์…" : "ส่งออก PDF"}
        </Button>
      }
    >
      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {exportStatus ? (
        <p
          role="status"
          className={
            exportStatus.kind === "ok"
              ? "text-[length:var(--text-micro)] text-ink-soft"
              : "text-[length:var(--text-micro)] text-brand"
          }
        >
          {exportStatus.text}
        </p>
      ) : null}

      {loading || !overview ? (
        <DashboardSkeleton />
      ) : (
        <div className="flex flex-col gap-5">
          <div
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            data-block="kpi"
          >
            <StatCard
              label="ยอดขายรวมทั้งชุด"
              value={formatNumber(overview.kpis.totalSales, 2)}
              unit={MONEY_UNIT}
            />
            <StatCard
              label="จำนวนใบเสร็จ"
              value={formatNumber(overview.kpis.rowCount)}
              unit="ใบ"
            />
            <StatCard
              label="ยอดขายเฉลี่ยต่อใบ"
              value={formatNumber(overview.kpis.avgSales, 2)}
              unit={MONEY_UNIT}
            />
            <StatCard
              label="จำนวนชิ้นรวม"
              value={formatNumber(overview.kpis.totalQuantity)}
              unit="ชิ้น"
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <GroupStatChart
              title="หมวดสินค้าใดทำยอดขายรวมสูงสุด"
              description="เรียงยอดขายรวมของแต่ละหมวดสินค้าเพื่อดูว่าหมวดใดสร้างรายได้มากที่สุด"
              chartId="product-line-total"
              ariaLabel="กราฟแท่งแนวนอนเปรียบเทียบยอดขายรวมของแต่ละหมวดสินค้า"
              data={overview.productLine}
            />
            <GroupStatChart
              title="ยอดขายเฉลี่ยต่อใบตามหมวดสินค้า"
              description="เทียบยอดเฉลี่ยต่อใบของแต่ละหมวด เพื่อดูว่าหมวดใดทำให้ลูกค้าจ่ายมากขึ้นต่อครั้ง"
              chartId="product-line-mean"
              ariaLabel="กราฟแท่งแนวนอนเปรียบเทียบยอดขายเฉลี่ยต่อใบของแต่ละหมวดสินค้า"
              data={overview.productLine}
              valueKey="mean"
            />
            <GroupStatChart
              title="สาขาใดทำยอดขายรวมสูงสุด"
              description="จัดลำดับยอดขายรวมตามสาขา เพื่อเทียบขนาดของแต่ละสาขา"
              chartId="branch-total"
              ariaLabel="กราฟแท่งแนวนอนเปรียบเทียบยอดขายรวมของแต่ละสาขา"
              data={overview.branch}
            />
            <GroupStatChart
              title="วิธีชำระเงินใดทำยอดขายรวมสูงสุด"
              description="แยกยอดขายรวมตามวิธีชำระเงิน เพื่อดูช่องทางที่ลูกค้าใช้มากที่สุด"
              chartId="payment-total"
              ariaLabel="กราฟแท่งแนวนอนเปรียบเทียบยอดขายรวมของแต่ละวิธีชำระเงิน"
              data={overview.payment}
            />

            <HourlySalesChart data={overview.hourly} />

            <SalesHistogramChart data={overview.salesDistribution} />

            <VariableBoxChart
              item={overview.boxByProductLine}
              title="การกระจายยอดขายต่อใบเสร็จแยกตามหมวดสินค้า"
            />

            <QualityAuditChart issues={overview.qualityIssues} />
          </div>

          <CorrelationHeatmap
            fields={overview.correlation.fields}
            values={overview.correlation.values}
          />

          <p
            data-block="source"
            className="text-[length:var(--text-micro)] text-ink-soft"
          >
            แหล่งข้อมูล {meta?.source ?? RAW_CSV_NAME} ชุดข้อมูลที่ทำความสะอาดแล้ว ·{" "}
            {formatNumber(meta?.rowCount ?? overview.kpis.rowCount)} แถว ·{" "}
            {meta ? formatBytes(meta.csvBytes) : "—"}
          </p>
        </div>
      )}
    </AppShell>
  );
}

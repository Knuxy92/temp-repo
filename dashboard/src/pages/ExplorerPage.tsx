import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, SearchX } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { FilterBar } from "@/components/FilterBar";
import { SummaryPanel } from "@/components/SummaryPanel";
import {
  FilterPendingSkeleton,
  SummarySkeleton,
  TableSkeleton,
} from "@/components/LoadingSkeletons";
import { VirtualTable } from "@/components/VirtualTable";
import { ChartCard } from "@/components/charts/Charts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useExplorerData } from "@/hooks/useExplorerData";
import { useViewportFill } from "@/hooks/useViewportFill";
import {
  CHART_COLORS,
  EXPLORER_VIEW_KEY,
  FILTER_DEBOUNCE_MS,
  MONEY_UNIT,
  SUMMARY_COLLAPSED_KEY,
} from "@/lib/config";
import { exportUrl, startDownload } from "@/lib/api";
import type { ExportFormat } from "@/lib/apiTypes";
import {
  createEmptyFilters,
  type CategoryStat,
  type Filters,
} from "@/lib/filters";
import { formatCompact, formatNumber } from "@/lib/format";
import { buildSurveyColumns } from "@/lib/surveyColumns";
import { cn } from "@/lib/utils";

const RESULT_COLUMNS = buildSurveyColumns([
  "invoiceId",
  "branch",
  "city",
  "productLine",
  "quantity",
  "unitPrice",
  "total",
  "date",
  "time",
  "payment",
  "customerType",
  "rating",
  "issueFlag",
]);

const AXIS_TICK = { fill: "var(--ink-soft)", fontSize: 13 };
const GRID_STROKE = "var(--border)";
const TOOLTIP_STYLE = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 14,
  color: "var(--ink)",
} as const;
const CURSOR_FILL = { fill: "var(--brand-accent)", fillOpacity: 0.16 } as const;

function chartHeight(count: number): number {
  return Math.min(Math.max(count * 34 + 20, 220), 540);
}

function CategoryTotalBarChart({
  title,
  description,
  chartId,
  ariaLabel,
  data,
  color,
}: {
  title: string;
  description: string;
  chartId: string;
  ariaLabel: string;
  data: CategoryStat[];
  color: string;
}) {
  const height = chartHeight(data.length);

  return (
    <ChartCard
      title={title}
      description={description}
      chartId={chartId}
      ariaLabel={ariaLabel}
      table={{
        caption: title,
        headers: ["กลุ่ม", "จำนวนใบเสร็จ", `ยอดขายรวม (${MONEY_UNIT})`],
        rows: data.map((row) => [
          row.label,
          formatNumber(row.count),
          formatNumber(row.total),
        ]),
      }}
      height={height}
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 620, height }}
      >
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 6, right: 66, bottom: 6, left: 8 }}
          barCategoryGap="22%"
        >
          <CartesianGrid stroke={GRID_STROKE} horizontal={false} />
          <XAxis
            type="number"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => formatCompact(Number(value))}
          />
          <YAxis
            type="category"
            dataKey="label"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            width={166}
            interval={0}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={CURSOR_FILL}
            formatter={(value) => [
              formatNumber(Number(value ?? 0)),
              `ยอดขายรวม (${MONEY_UNIT})`,
            ]}
          />
          <Bar
            dataKey="total"
            fill={color}
            radius={[0, 3, 3, 0]}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="total"
              position="right"
              formatter={(value: unknown) => formatCompact(Number(value ?? 0))}
              fill="var(--ink-soft)"
              fontSize={13}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

type ExplorerView = "table" | "charts";

function readStoredView(): ExplorerView {
  try {
    return localStorage.getItem(EXPLORER_VIEW_KEY) === "charts"
      ? "charts"
      : "table";
  } catch {
    return "table";
  }
}

function readStoredCollapsed(): boolean {
  try {
    return localStorage.getItem(SUMMARY_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function ExplorerPage() {
  const [filters, setFilters] = useState<Filters>(createEmptyFilters);
  const [view, setView] = useState<ExplorerView>(readStoredView);
  const [summaryCollapsed, setSummaryCollapsed] =
    useState<boolean>(readStoredCollapsed);
  const [pageSize, setPageSize] = useState(100);
  const [page, setPage] = useState(0);
  const { ref: resultsRef, height: resultsHeight } =
    useViewportFill<HTMLDivElement>();
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const effectiveFilters = useDebouncedValue(filters, FILTER_DEBOUNCE_MS);
  const {
    options,
    meta,
    total,
    rows,
    summary,
    stats,
    loading,
    summaryFetching,
    pageFetching,
    error,
  } = useExplorerData(effectiveFilters, page, pageSize);
  const pending = filters !== effectiveFilters || summaryFetching;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    setPage(0);
  }, [effectiveFilters, pageSize]);

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages - 1));
  }, [totalPages]);

  useEffect(() => {
    try {
      localStorage.setItem(EXPLORER_VIEW_KEY, view);
    } catch {
      // storage เต็มหรือโหมด private ก็ข้าม แค่ไม่จำสถานะ
    }
  }, [view]);

  function toggleSummary() {
    setSummaryCollapsed((previous) => {
      const next = !previous;
      try {
        localStorage.setItem(SUMMARY_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // ไม่จำสถานะก็ไม่เป็นไร
      }
      return next;
    });
  }

  function handleReset() {
    setFilters(createEmptyFilters());
  }

  // ให้ server สร้างไฟล์จากตัวกรองที่ใช้อยู่ แล้วเบราว์เซอร์ดาวน์โหลดตรง ๆ
  function handleExport(format: ExportFormat) {
    if (exporting || total === 0) return;

    const filename = `supermarket-filtered-${total}.${format}`;
    startDownload(exportUrl(format, effectiveFilters));
    setExporting(true);
    setExportStatus({ kind: "ok", text: `เริ่มดาวน์โหลด ${filename}` });
    window.setTimeout(() => setExporting(false), 2500);
  }

  return (
    <AppShell
      title="สำรวจรายใบเสร็จ"
      breadcrumb="ภาพรวมยอดขาย / สำรวจรายใบเสร็จ"
      description="กรองรายใบเสร็จตามหมวดสินค้า สาขา เมือง วิธีชำระเงิน ประเภทลูกค้า และช่วงยอดขาย พร้อมคลิกหัวคอลัมน์เพื่อเรียงลำดับข้อมูลได้ทันที"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport("csv")}
            disabled={loading || exporting || total === 0}
            className="gap-1.5"
          >
            <Download className="size-4" aria-hidden="true" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport("xlsx")}
            disabled={loading || exporting || total === 0}
            aria-busy={exporting}
            className="gap-1.5"
          >
            <Download className="size-4" aria-hidden="true" />
            {exporting ? "กำลังเริ่มดาวน์โหลด…" : "Export Excel"}
          </Button>
        </div>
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
              ? "text-[length:var(--text-micro)] text-good"
              : "text-[length:var(--text-micro)] text-bad"
          }
        >
          {exportStatus.text}
        </p>
      ) : null}

      <div className="flex flex-col gap-5">
        <div data-block="filterbar">
          <FilterBar
            filters={filters}
            options={options}
            onChange={setFilters}
            onReset={handleReset}
          />
        </div>

        <div
          className={cn(
            "grid gap-5",
            summaryCollapsed
              ? "xl:grid-cols-[minmax(0,1fr)_112px]"
              : "xl:grid-cols-[minmax(0,1fr)_320px]",
          )}
          data-block="explorer-results"
        >
          <div
            ref={resultsRef}
            className="card-surface flex min-w-0 flex-col overflow-hidden"
            style={resultsHeight ? { height: resultsHeight } : undefined}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
              <p
                className="text-[length:var(--text-sm)] text-ink-soft"
                aria-live="polite"
              >
                {loading ? (
                  "กำลังโหลดข้อมูล…"
                ) : (
                  <>
                    พบ{" "}
                    <span className="num font-medium text-ink">
                      {formatNumber(total)}
                    </span>{" "}
                    จาก {formatNumber(meta?.rowCount ?? total)} ใบเสร็จ
                  </>
                )}
              </p>
              <div className="flex items-center gap-2">
                {pending && !loading ? (
                  <span className="text-[length:var(--text-micro)] text-ink-soft">
                    กำลังปรับผลลัพธ์…
                  </span>
                ) : null}
                <div className="flex rounded-lg bg-paper p-0.5 ring-1 ring-border">
                  <Button
                    variant={view === "table" ? "default" : "ghost"}
                    size="sm"
                    aria-pressed={view === "table"}
                    onClick={() => setView("table")}
                    className="rounded-[6px]"
                  >
                    ตาราง
                  </Button>
                  <Button
                    variant={view === "charts" ? "default" : "ghost"}
                    size="sm"
                    aria-pressed={view === "charts"}
                    onClick={() => setView("charts")}
                    className="rounded-[6px]"
                  >
                    กราฟ
                  </Button>
                </div>
              </div>
            </div>

            <div
              className={cn(
                "min-h-0 flex-1 overflow-hidden transition-opacity",
                pageFetching && !loading && !pending && "opacity-60",
              )}
            >
              {loading ? (
                <TableSkeleton />
              ) : pending ? (
                <FilterPendingSkeleton view={view} />
              ) : view === "charts" ? (
                total === 0 ? (
                  <div className="flex h-[560px] flex-col items-center justify-center gap-3 px-6 text-center">
                    <SearchX
                      className="size-8 text-brand-mid"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-ink-soft">
                      ไม่มีข้อมูลสำหรับสร้างกราฟ
                    </p>
                  </div>
                ) : (
                  <div className="h-[560px] overflow-auto p-4">
                    <div className="flex flex-col gap-4">
                      <CategoryTotalBarChart
                        title="ยอดขายรวมตามหมวดสินค้าในกลุ่มที่เลือก"
                        description="เทียบยอดขายรวมของแต่ละหมวดสินค้าในกลุ่มที่กรองไว้ ใช้ดูหมวดที่สร้างรายได้สูงสุด"
                        chartId="explorer-product-line-total"
                        ariaLabel="กราฟแท่งแสดงยอดขายรวมตามหมวดสินค้าในกลุ่มที่เลือก"
                        data={stats.productLines}
                        color={CHART_COLORS[0]}
                      />
                      <CategoryTotalBarChart
                        title="ยอดขายรวมตามสาขาในกลุ่มที่เลือก"
                        description="เทียบยอดขายรวมของแต่ละสาขาในกลุ่มที่กรองไว้ ใช้ดูสาขาที่ทำยอดได้มากที่สุด"
                        chartId="explorer-branch-total"
                        ariaLabel="กราฟแท่งแสดงยอดขายรวมตามสาขาในกลุ่มที่เลือก"
                        data={stats.branches}
                        color={CHART_COLORS[1]}
                      />
                      <CategoryTotalBarChart
                        title="ยอดขายรวมตามวิธีชำระเงินในกลุ่มที่เลือก"
                        description="เทียบยอดขายรวมของแต่ละวิธีชำระเงินในกลุ่มที่กรองไว้ ใช้ดูช่องทางที่ลูกค้าใช้มากที่สุด"
                        chartId="explorer-payment-total"
                        ariaLabel="กราฟแท่งแสดงยอดขายรวมตามวิธีชำระเงินในกลุ่มที่เลือก"
                        data={stats.payments}
                        color={CHART_COLORS[2]}
                      />
                    </div>
                  </div>
                )
              ) : total === 0 ? (
                <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                  <SearchX
                    className="size-8 text-brand-mid"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[length:var(--text-h2)] font-semibold text-ink">
                      ไม่พบข้อมูลที่ตรงกับเงื่อนไข
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      ลองลดจำนวนตัวกรองหรือล้างเงื่อนไขทั้งหมด
                    </p>
                  </div>
                  <Button variant="outline" onClick={handleReset}>
                    ล้างตัวกรอง
                  </Button>
                </div>
              ) : (
                <VirtualTable
                  columns={RESULT_COLUMNS}
                  rows={rows}
                  ariaLabel="ตารางรายใบเสร็จที่ตรงกับตัวกรอง"
                  rowKey={(row) => row.invoiceId}
                  heightClass="h-full"
                />
              )}
            </div>

            {!loading && !pending && view === "table" && total > 0 ? (
              <div
                className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border px-4 py-3"
                data-block="pagination"
              >
                <label className="flex items-center gap-2 text-[length:var(--text-sm)] text-ink-soft">
                  ต่อหน้า
                  <select
                    value={pageSize}
                    onChange={(event) =>
                      setPageSize(Number(event.target.value))
                    }
                    className="h-8 rounded-[8px] border border-input bg-surface px-2 text-[length:var(--text-sm)] text-ink outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    {[100, 200, 500, 1000].map((size) => (
                      <option key={size} value={size}>
                        {formatNumber(size)}
                      </option>
                    ))}
                  </select>
                </label>

                <span className="num text-[length:var(--text-sm)] text-ink-soft">
                  {formatNumber(page * pageSize + 1)}–
                  {formatNumber(Math.min((page + 1) * pageSize, total))} จาก{" "}
                  {formatNumber(total)} ใบเสร็จ
                </span>

                <div className="ml-auto flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPage((current) => Math.max(0, current - 1))
                    }
                    disabled={page === 0}
                    aria-label="หน้าก่อนหน้า"
                  >
                    ก่อนหน้า
                  </Button>
                  <span className="num text-[length:var(--text-sm)] text-ink-soft">
                    หน้า {formatNumber(page + 1)} / {formatNumber(totalPages)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(totalPages - 1, current + 1),
                      )
                    }
                    disabled={page >= totalPages - 1}
                    aria-label="หน้าถัดไป"
                  >
                    ถัดไป
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          <div
            className="xl:sticky xl:top-[96px] xl:max-h-[calc(100dvh-120px)] xl:self-start xl:overflow-auto"
            data-block="summary-panel"
          >
            {loading || pending || summary === null ? (
              summaryCollapsed ? (
                <div className="card-surface skeleton-block h-24 xl:h-72" />
              ) : (
                <div className="card-surface">
                  <SummarySkeleton />
                </div>
              )
            ) : (
              <SummaryPanel
                summary={summary}
                collapsed={summaryCollapsed}
                onToggle={toggleSummary}
              />
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

"use client";

import AppIcon, { type AppIconName, type IconTone } from "@/components/AppIcon";
import type { AccountStats, CarrierStats } from "@/lib/accountStats";

function share(part: number, total: number): string {
  if (total <= 0) return "0%";
  return `${Math.round((part / total) * 100)}%`;
}

function DonutChart({
  segments,
  total,
  size = 96,
}: {
  segments: { value: number; color: string }[];
  total: number;
  size?: number;
}) {
  const drawn = segments.filter((segment) => segment.value > 0);
  const r = size / 2 - 10;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let cursor = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--color-border)" strokeWidth="10" />
      {drawn.map((segment) => {
        const length = (segment.value / total) * circumference;
        const rotation = cursor * 360 - 90;
        cursor += segment.value / total;
        return (
          <circle
            key={segment.color}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={segment.color}
            strokeWidth="10"
            strokeDasharray={`${length} ${circumference}`}
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
            }}
          />
        );
      })}
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--color-primary)"
        fontSize="18"
        fontWeight="700"
      >
        {total}
      </text>
    </svg>
  );
}

function BarChart({
  bars,
  color,
}: {
  bars: { label: string; value: number }[];
  color: string;
}) {
  const max = Math.max(...bars.map((bar) => bar.value), 1);
  return (
    <div className="flex items-end gap-1.5 h-24">
      {bars.map((bar) => (
        <div key={bar.label} className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <span className="text-[10px] font-medium tabular-nums" style={{ color: "var(--color-muted)" }}>
            {bar.value > 0 ? bar.value : ""}
          </span>
          <div
            className="w-full rounded-t-md"
            style={{
              height: `${Math.max(3, (bar.value / max) * 64)}px`,
              background: bar.value > 0 ? color : "var(--color-border)",
            }}
          />
          <span className="text-[10px] text-center leading-none" style={{ color: "var(--color-muted)" }}>
            {bar.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function CarrierCard({
  name,
  tone,
  stats,
}: {
  name: string;
  tone: "red" | "yellow";
  stats: CarrierStats;
}) {
  const caption = stats.closed > 0
    ? `${stats.delivered}/${stats.closed} đơn đã kết thúc`
    : "Chưa có đơn kết thúc";
  const badge = tone === "red"
    ? { background: "#FEE2E2", color: "#B91C1C" }
    : { background: "#FEF3C7", color: "#B45309" };

  return (
    <div className="rounded-xl p-3.5" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold px-1.5 py-0.5 rounded" style={badge}>{name}</span>
        <span className="text-sm tabular-nums font-bold" style={{ color: "var(--color-primary)" }}>{stats.total}</span>
      </div>
      <div className="flex items-center gap-1.5 mb-1">
        <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--color-border)" }}>
          <div
            className="h-full rounded-full"
            style={{
              width: `${stats.successRate ?? 0}%`,
              background: "var(--color-accent-green)",
            }}
          />
        </div>
        <span className="text-xs tabular-nums shrink-0" style={{ color: "var(--color-muted)" }}>
          {stats.successRate === null ? "—" : `${stats.successRate}%`}
        </span>
      </div>
      <div className="text-xs" style={{ color: "var(--color-muted)" }}>{caption}</div>
      <div className="text-xs mt-1" style={{ color: "var(--color-secondary)" }}>
        Đang đi {stats.inTransit} · Hoàn {stats.returned} · Hủy {stats.cancelled}
      </div>
    </div>
  );
}

function dayText(value: number | null): string {
  return value === null ? "—" : `${value}d`;
}

/**
 * Khối thống kê tài khoản: các nhóm cộng đủ tổng, tỷ lệ trên đơn đã kết thúc.
 *
 * @param stats - Số đã tính, hoặc null khi tải lỗi.
 * @param loading - Đang gọi API.
 * @returns Thẻ thống kê.
 */
export default function AccountStatsPanel({
  stats,
  loading,
}: {
  stats: AccountStats | null;
  loading: boolean;
}) {
  const tiles: {
    label: string;
    value: number;
    icon: AppIconName;
    tone: Exclude<IconTone, "inherit">;
    color: string;
  }[] = stats ? [
    { label: "Đã giao", value: stats.delivered, icon: "check", tone: "green", color: "#16A34A" },
    { label: "Đang vận chuyển", value: stats.inTransit, icon: "truck", tone: "blue", color: "#2563EB" },
    { label: "Hoàn hàng", value: stats.returned, icon: "return", tone: "orange", color: "#EA580C" },
    { label: "Đã hủy", value: stats.cancelled, icon: "cancel", tone: "red", color: "#DC2626" },
    ...(stats.unchecked > 0
      ? [{ label: "Chưa tra", value: stats.unchecked, icon: "package" as const, tone: "slate" as const, color: "#64748B" }]
      : []),
  ] : [];

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        boxShadow: "var(--shadow-card)",
      }}
    >
      <div className="px-5 py-4 flex items-center justify-between gap-3" style={{ borderBottom: "1px solid var(--color-border)" }}>
        <div className="flex items-center gap-2 min-w-0">
          <AppIcon name="clipboard" size="sm" tile tone="shopee" />
          <div>
            <h2 className="text-sm font-semibold" style={{ color: "var(--color-primary)" }}>Thống kê tài khoản</h2>
            <p className="text-xs" style={{ color: "var(--color-muted)" }}>Gồm cả đơn đã ẩn</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((item) => <div key={item} className="skeleton h-14 rounded-xl" />)}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton h-16 rounded-xl" />)}
          </div>
        </div>
      ) : stats ? (
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Tổng", value: stats.total },
              { label: "Đang mở", value: stats.open },
              { label: "Đã ẩn", value: stats.archived },
            ].map((item) => (
              <div key={item.label} className="rounded-xl px-2 py-3 text-center" style={{ background: "var(--color-bg)" }}>
                <div className="text-xl font-bold tabular-nums" style={{ color: "var(--color-primary)" }}>{item.value}</div>
                <div className="text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>{item.label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {tiles.map((tile) => (
              <div key={tile.label} className="rounded-xl p-3" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
                <AppIcon name={tile.icon} size="sm" tile tone={tile.tone} />
                <div className="text-xl font-bold tabular-nums mt-2" style={{ color: tile.color }}>{tile.value}</div>
                <div className="text-xs leading-tight" style={{ color: "var(--color-muted)" }}>{tile.label}</div>
                <div className="text-xs tabular-nums" style={{ color: "var(--color-secondary)" }}>{share(tile.value, stats.total)}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl p-4" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="text-xs font-semibold" style={{ color: "var(--color-secondary)" }}>
                Giao thành công trên đơn đã kết thúc
              </div>
              <div className="text-sm font-bold tabular-nums" style={{ color: "var(--color-accent-green)" }}>
                {stats.successRate === null ? "—" : `${stats.successRate}%`}
              </div>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--color-border)" }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${stats.successRate ?? 0}%`, background: "var(--color-accent-green)" }}
              />
            </div>
            <p className="text-xs mt-2" style={{ color: "var(--color-muted)" }}>
              {stats.closed > 0
                ? `${stats.delivered}/${stats.closed} đơn đã giao, hủy hoặc hoàn. Đơn đang đi và chưa tra không tính.`
                : "Chưa có đơn kết thúc."}
            </p>
          </div>

          <div className="rounded-xl p-4 flex items-center gap-4" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
            <DonutChart
              total={stats.total}
              segments={tiles.map((tile) => ({ value: tile.value, color: tile.color }))}
            />
            <div className="flex-1 space-y-1.5 min-w-0">
              {tiles.map((tile) => (
                <div key={tile.label} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: tile.color }} />
                  <span className="text-xs flex-1 truncate" style={{ color: "var(--color-secondary)" }}>{tile.label}</span>
                  <span className="text-xs font-semibold tabular-nums" style={{ color: "var(--color-primary)" }}>{tile.value}</span>
                  <span className="text-xs tabular-nums w-9 text-right" style={{ color: "var(--color-muted)" }}>
                    {share(tile.value, stats.total)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <CarrierCard name="GHN" tone="red" stats={stats.ghn} />
            <CarrierCard name="SPX" tone="yellow" stats={stats.spx} />
          </div>

          <div className="rounded-xl p-4" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
            <div className="text-xs font-semibold mb-1" style={{ color: "var(--color-secondary)" }}>
              Từ ngày thêm đơn đến ngày giao
            </div>
            <p className="text-xs mb-3" style={{ color: "var(--color-muted)" }}>
              Lịch Việt Nam
              {stats.delivered > 0 ? ` · tính trên ${stats.timedDelivered}/${stats.delivered} đơn đã giao` : ""}
            </p>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[
                { label: "Trung vị", value: dayText(stats.medianDays), color: "var(--color-shopee)" },
                { label: "Trung bình", value: dayText(stats.avgDays), color: "var(--color-accent-blue)" },
                { label: "Nhanh nhất", value: dayText(stats.fastestDays), color: "var(--color-accent-green)" },
                { label: "Chậm nhất", value: dayText(stats.slowestDays), color: "var(--color-accent-orange)" },
              ].map((item) => (
                <div key={item.label} className="text-center">
                  <div className="text-lg font-bold tabular-nums" style={{ color: item.color }}>{item.value}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: "var(--color-muted)" }}>{item.label}</div>
                </div>
              ))}
            </div>
            <BarChart
              color="var(--color-accent-blue)"
              bars={[
                { label: "0d", value: stats.deliveryBuckets[0] },
                { label: "1d", value: stats.deliveryBuckets[1] },
                { label: "2d", value: stats.deliveryBuckets[2] },
                { label: "3d", value: stats.deliveryBuckets[3] },
                { label: "4d", value: stats.deliveryBuckets[4] },
                { label: "5d", value: stats.deliveryBuckets[5] },
                { label: "6-10", value: stats.deliveryBuckets[6] },
                { label: "11+", value: stats.deliveryBuckets[7] },
              ]}
            />
          </div>

          <div className="rounded-xl p-4" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
            <div className="text-xs font-semibold mb-3" style={{ color: "var(--color-secondary)" }}>
              Đơn thêm vào app, 6 tháng gần nhất
            </div>
            <BarChart
              color="var(--color-shopee)"
              bars={stats.monthlyAdded.map((month) => ({ label: month.label, value: month.count }))}
            />
          </div>

          <div className="rounded-xl px-4 py-3" style={{ background: "rgba(238,77,45,0.04)", border: "1px solid rgba(238,77,45,0.12)" }}>
            <p className="text-xs leading-relaxed" style={{ color: "var(--color-secondary)" }}>
              {stats.closed > 0 ? (
                <>
                  Tỷ lệ giao thành công{" "}
                  <span className="font-semibold" style={{ color: "var(--color-accent-green)" }}>
                    {stats.successRate}%
                  </span>
                  {" "}trên {stats.delivered}/{stats.closed} đơn đã kết thúc
                  {stats.medianDays !== null && (
                    <>
                      . Trung vị{" "}
                      <span className="font-semibold" style={{ color: "var(--color-shopee)" }}>
                        {stats.medianDays} ngày
                      </span>
                      {" "}từ lúc thêm đơn
                    </>
                  )}
                  .
                </>
              ) : (
                <span style={{ color: "var(--color-muted)" }}>
                  Chưa có đơn kết thúc. Tỷ lệ hiện khi có đơn đã giao, hủy hoặc hoàn.
                </span>
              )}
            </p>
          </div>
        </div>
      ) : (
        <div className="p-5 text-center text-xs" style={{ color: "var(--color-muted)" }}>
          Không thể tải thống kê
        </div>
      )}
    </div>
  );
}

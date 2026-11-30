import type { Tracking } from "@/types";
import { classifyParcel, type ParcelState } from "@/lib/parcelStatus";

const VN_TZ = "Asia/Ho_Chi_Minh";

export interface CarrierStats {
  total: number;
  delivered: number;
  returned: number;
  cancelled: number;
  inTransit: number;
  unchecked: number;
  closed: number;
  successRate: number | null;
}

export interface AccountStats {
  total: number;
  open: number;
  archived: number;
  delivered: number;
  cancelled: number;
  returned: number;
  inTransit: number;
  unchecked: number;
  closed: number;
  successRate: number | null;
  ghn: CarrierStats;
  spx: CarrierStats;
  medianDays: number | null;
  avgDays: number | null;
  fastestDays: number | null;
  slowestDays: number | null;
  timedDelivered: number;
  deliveryBuckets: number[];
  monthlyAdded: { label: string; count: number }[];
}

interface VnDate {
  year: number;
  month: number;
  day: number;
}

/**
 * Đọc ngày theo lịch Việt Nam.
 *
 * @param date - Mốc thời gian UTC.
 * @returns Năm, tháng, ngày tại Asia/Ho_Chi_Minh, hoặc null nếu mốc hỏng.
 */
function vnDate(date: Date): VnDate | null {
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: VN_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const pick = (type: string): number =>
    Number(parts.find((part) => part.type === type)?.value);
  const year = pick("year");
  const month = pick("month");
  const day = pick("day");
  if (!year || !month || !day) return null;
  return { year, month, day };
}

/**
 * Đổi ngày lịch thành số ngày UTC để trừ.
 *
 * @param value - Ngày lịch Việt Nam.
 * @returns Mốc 00:00 UTC của ngày đó, tính bằng mili giây.
 */
function dayNumber(value: VnDate): number {
  return Date.UTC(value.year, value.month - 1, value.day);
}

/**
 * Số ngày lịch Việt Nam từ mốc đầu tới mốc sau.
 *
 * @param from - Mốc bắt đầu.
 * @param to - Mốc kết thúc.
 * @returns Số ngày, âm nếu kết thúc trước lúc bắt đầu.
 */
function daysBetween(from: Date, to: Date): number | null {
  const start = vnDate(from);
  const end = vnDate(to);
  if (!start || !end) return null;
  return Math.round((dayNumber(end) - dayNumber(start)) / 86400000);
}

/**
 * Đổi giờ tường Việt Nam thành Date.
 *
 * @param year - Năm.
 * @param month - Tháng 1-12.
 * @param day - Ngày.
 * @param hour - Giờ 0-23.
 * @param minute - Phút.
 * @returns Mốc UTC tương ứng UTC+7.
 */
function vnWallClock(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  return new Date(Date.UTC(year, month - 1, day, hour - 7, minute));
}

/**
 * Đọc last_status_time lưu dạng ISO hoặc chuỗi giờ Việt Nam.
 *
 * @param raw - Chuỗi trong database.
 * @returns Date, hoặc null khi không nhận ra định dạng.
 */
export function parseStatusTime(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  const text = raw.trim();

  const timeFirst = text.match(
    /^(\d{1,2}):(\d{2})\s+(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
  );
  if (timeFirst) {
    return vnWallClock(
      Number(timeFirst[5]),
      Number(timeFirst[4]),
      Number(timeFirst[3]),
      Number(timeFirst[1]),
      Number(timeFirst[2]),
    );
  }

  const dateFirst = text.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,|\s)+(\d{1,2}):(\d{2})$/,
  );
  if (dateFirst) {
    return vnWallClock(
      Number(dateFirst[3]),
      Number(dateFirst[2]),
      Number(dateFirst[1]),
      Number(dateFirst[4]),
      Number(dateFirst[5]),
    );
  }

  if (/^\d{4}-\d{2}-\d{2}/.test(text) || text.includes("T")) {
    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

/**
 * Trung vị, làm tròn khi số phần tử chẵn.
 *
 * @param values - Các số ngày.
 * @returns Trung vị, hoặc null khi rỗng.
 */
function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function emptyCarrier(): CarrierStats {
  return {
    total: 0,
    delivered: 0,
    returned: 0,
    cancelled: 0,
    inTransit: 0,
    unchecked: 0,
    closed: 0,
    successRate: null,
  };
}

/**
 * Tỷ lệ đã giao trên đơn đã kết thúc.
 *
 * @param delivered - Số đã giao.
 * @param closed - Đã giao + hủy + hoàn.
 * @returns Phần trăm làm tròn, hoặc null khi chưa có đơn kết thúc.
 */
function successRate(delivered: number, closed: number): number | null {
  if (closed <= 0) return null;
  return Math.round((delivered / closed) * 100);
}

function addState(bucket: CarrierStats, state: ParcelState): void {
  bucket.total += 1;
  if (state === "delivered") bucket.delivered += 1;
  else if (state === "returned") bucket.returned += 1;
  else if (state === "cancelled") bucket.cancelled += 1;
  else if (state === "in_transit") bucket.inTransit += 1;
  else bucket.unchecked += 1;
}

function finishCarrier(bucket: CarrierStats): CarrierStats {
  const closed = bucket.delivered + bucket.returned + bucket.cancelled;
  return {
    ...bucket,
    closed,
    successRate: successRate(bucket.delivered, closed),
  };
}

/**
 * Lùi một số tháng trên lịch.
 *
 * @param year - Năm gốc.
 * @param month - Tháng gốc, 1-12.
 * @param back - Số tháng cần lùi.
 * @returns Tháng đích.
 */
function shiftMonth(
  year: number,
  month: number,
  back: number,
): { year: number; month: number } {
  const index = year * 12 + (month - 1) - back;
  return {
    year: Math.floor(index / 12),
    month: (index % 12) + 1,
  };
}

/**
 * Thống kê tài khoản từ toàn bộ đơn, kể cả đơn đã ẩn.
 *
 * Thời gian giao là số ngày lịch Việt Nam từ lúc thêm đơn tới lúc giao.
 *
 * @param all - Danh sách đơn của user.
 * @returns Các số đã phân nhóm, tỷ lệ và phân bố ngày.
 */
export function calcAccountStats(all: Tracking[]): AccountStats {
  const counts: Record<ParcelState, number> = {
    delivered: 0,
    cancelled: 0,
    returned: 0,
    in_transit: 0,
    unchecked: 0,
  };
  let open = 0;
  const ghn = emptyCarrier();
  const spx = emptyCarrier();
  const deliveryDays: number[] = [];
  let deliveredCount = 0;

  for (const tracking of all) {
    const state = classifyParcel(tracking);
    if (!tracking.is_archived) open += 1;
    counts[state] += 1;
    if (tracking.carrier === "ghn") addState(ghn, state);
    if (tracking.carrier === "spx") addState(spx, state);

    if (state !== "delivered") continue;
    deliveredCount += 1;
    const end = parseStatusTime(tracking.last_status_time);
    const start = new Date(tracking.created_at);
    if (!end) continue;
    const days = daysBetween(start, end);
    if (days === null || days < 0) continue;
    deliveryDays.push(days);
  }

  const deliveryBuckets = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const days of deliveryDays) {
    if (days <= 5) deliveryBuckets[days] += 1;
    else if (days <= 10) deliveryBuckets[6] += 1;
    else deliveryBuckets[7] += 1;
  }

  const today = vnDate(new Date()) || {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    day: 1,
  };
  const monthlyAdded = Array.from({ length: 6 }, (_, index) => {
    const back = 5 - index;
    const point = shiftMonth(today.year, today.month, back);
    const label = `${point.month}/${String(point.year).slice(-2)}`;
    const count = all.filter((tracking) => {
      const created = vnDate(new Date(tracking.created_at));
      return created?.year === point.year && created.month === point.month;
    }).length;
    return { label, count };
  });

  const closed = counts.delivered + counts.cancelled + counts.returned;
  const avgDays = deliveryDays.length
    ? Math.round(deliveryDays.reduce((sum, days) => sum + days, 0) / deliveryDays.length)
    : null;

  return {
    total: all.length,
    open,
    archived: all.length - open,
    delivered: counts.delivered,
    cancelled: counts.cancelled,
    returned: counts.returned,
    inTransit: counts.in_transit,
    unchecked: counts.unchecked,
    closed,
    successRate: successRate(counts.delivered, closed),
    ghn: finishCarrier(ghn),
    spx: finishCarrier(spx),
    medianDays: median(deliveryDays),
    avgDays,
    fastestDays: deliveryDays.length ? Math.min(...deliveryDays) : null,
    slowestDays: deliveryDays.length ? Math.max(...deliveryDays) : null,
    timedDelivered: deliveryDays.length,
    deliveryBuckets,
    monthlyAdded,
  };
}

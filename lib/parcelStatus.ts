export type ParcelState =
  | "delivered"
  | "cancelled"
  | "returned"
  | "unchecked"
  | "in_transit";

export interface ParcelLike {
  last_status?: string | null;
  is_delivered?: boolean;
}

function normalized(status?: string | null): string {
  return (status || "").toLowerCase().trim();
}

/**
 * Trạng thái hoàn hàng, sau khi gỡ "hoàn thành" và "hoàn tất".
 *
 * @param low - Trạng thái đã viết thường.
 * @returns true khi đơn đang hoàn hoặc đã trả.
 */
function isReturnedStatus(low: string): boolean {
  if (!low) return false;
  const stripped = low
    .replace(/hoàn thành/g, " ")
    .replace(/hoàn tất/g, " ");
  return (
    stripped.includes("hoàn")
    || stripped.includes("trả về")
    || stripped.includes("trả hàng")
    || stripped.includes("return")
  );
}

/**
 * Trạng thái đã giao tới người nhận.
 *
 * @param low - Trạng thái đã viết thường.
 * @returns true khi chữ mô tả giao thành công.
 */
function isDeliveredText(low: string): boolean {
  if (!low) return false;
  if (
    low.includes("không thành công")
    || low.includes("undelivered")
    || low.includes("not delivered")
  ) {
    return false;
  }
  return (
    low.includes("giao hàng thành công")
    || low.includes("giao thành công")
    || low.includes("delivered")
    || low.includes("hoàn thành")
  );
}

/**
 * Trạng thái đã hủy.
 *
 * @param low - Trạng thái đã viết thường.
 * @returns true khi đơn bị hủy.
 */
function isCancelledStatus(low: string): boolean {
  return low.includes("huỷ") || low.includes("hủy") || low.includes("cancel");
}

/**
 * Xếp một đơn vào đúng một nhóm.
 *
 * Hoàn hàng được xét trước đã giao, để "hoàn hàng thành công"
 * không bị tính là đã giao. "Hoàn thành" và "hoàn tất" không phải hoàn hàng.
 *
 * @param parcel - Cờ đã giao và câu trạng thái.
 * @returns Nhóm duy nhất của đơn.
 */
export function classifyParcel(parcel: ParcelLike): ParcelState {
  const low = normalized(parcel.last_status);
  if (isReturnedStatus(low)) return "returned";
  if (parcel.is_delivered || isDeliveredText(low)) return "delivered";
  if (isCancelledStatus(low)) return "cancelled";
  if (!low) return "unchecked";
  return "in_transit";
}

/**
 * Đơn đã kết thúc: giao, hủy hoặc hoàn.
 *
 * @param parcel - Cờ đã giao và câu trạng thái.
 * @returns true khi không còn đang vận chuyển.
 */
export function isClosedParcel(parcel: ParcelLike): boolean {
  const state = classifyParcel(parcel);
  return state === "delivered" || state === "cancelled" || state === "returned";
}

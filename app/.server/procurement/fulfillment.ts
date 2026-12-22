/** Aturan murni (tanpa database) untuk quantity 6 desimal dan status fulfillment PR. */
export type LineFulfillment = "OPEN" | "PARTIALLY_ALLOCATED" | "CLOSED" | "CANCELLED";
export type HeaderFulfillment = "OPEN" | "PARTIALLY_ALLOCATED" | "COMPLETED" | "CANCELLED";

export function toScaled(value: unknown): bigint {
  const [whole, fraction = ""] = String(value ?? "0").split(".");
  return BigInt(whole || "0") * 1_000_000n + BigInt((fraction + "000000").slice(0, 6));
}

export function fromScaled(value: bigint): string {
  const abs = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${abs / 1_000_000n}.${String(abs % 1_000_000n).padStart(6, "0")}`;
}

/** Quantity yang dibatalkan tidak pernah dihitung sebagai alokasi. */
export function lineFulfillment(requested: bigint, allocated: bigint, cancelled: bigint): LineFulfillment {
  if (requested - allocated - cancelled <= 0n) return cancelled > 0n ? "CANCELLED" : "CLOSED";
  return allocated > 0n ? "PARTIALLY_ALLOCATED" : "OPEN";
}

export function headerFulfillment(lines: LineFulfillment[]): HeaderFulfillment {
  if (lines.length && lines.every((s) => s === "CANCELLED")) return "CANCELLED";
  if (lines.length && lines.every((s) => s === "CLOSED" || s === "CANCELLED")) return "COMPLETED";
  return lines.some((s) => s === "CLOSED" || s === "PARTIALLY_ALLOCATED") ? "PARTIALLY_ALLOCATED" : "OPEN";
}

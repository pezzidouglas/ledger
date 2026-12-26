export function dash(value: string | number | boolean | null | undefined): string {
  if (value == null || value === "") return "—";
  return String(value);
}

export function formatPrice(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatPct(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}%`;
}

export function formatYield(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export function formatChange(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}`;
}

export function formatCompact(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatMultiple(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return "—";
  return value.toFixed(digits);
}

export function toneClass(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value) || value === 0) return "text-muted";
  return value > 0 ? "text-up" : "text-down";
}

export function heatClass(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "bg-panel-2";
  if (value >= 2) return "bg-up/30";
  if (value >= 0.4) return "bg-up/15";
  if (value <= -2) return "bg-down/30";
  if (value <= -0.4) return "bg-down/15";
  return "bg-panel-2";
}

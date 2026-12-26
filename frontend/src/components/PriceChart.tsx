import { useMemo, useState } from "react";
import { formatPrice } from "../format";

type Point = { t: string; value: number };

type PriceChartProps = {
  points: Point[];
  height?: number;
  color?: string;
  valueLabel?: string;
};

export function PriceChart({
  points,
  height = 220,
  color = "#d4a24c",
  valueLabel = "Price",
}: PriceChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 640;
  const pad = { top: 16, right: 12, bottom: 24, left: 48 };

  const geometry = useMemo(() => {
    if (points.length < 2) return null;
    const values = points.map((point) => point.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const coords = points.map((point, index) => {
      const x = pad.left + (index / (points.length - 1)) * innerW;
      const y = pad.top + (1 - (point.value - min) / span) * innerH;
      return { x, y, point };
    });
    const path = coords
      .map((coord, index) => `${index === 0 ? "M" : "L"}${coord.x.toFixed(2)},${coord.y.toFixed(2)}`)
      .join(" ");
    const area = `${path} L${coords[coords.length - 1].x.toFixed(2)},${(height - pad.bottom).toFixed(2)} L${coords[0].x.toFixed(2)},${(height - pad.bottom).toFixed(2)} Z`;
    return { min, max, coords, path, area };
  }, [height, points]);

  if (!geometry) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-rule bg-paper-2 text-sm text-ink-soft"
        style={{ height }}
      >
        Chart data unavailable
      </div>
    );
  }

  const active = hover != null ? geometry.coords[hover] : geometry.coords[geometry.coords.length - 1];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * width;
          let nearest = 0;
          let best = Infinity;
          geometry.coords.forEach((coord, index) => {
            const dist = Math.abs(coord.x - x);
            if (dist < best) {
              best = dist;
              nearest = index;
            }
          });
          setHover(nearest);
        }}
      >
        <text x={8} y={pad.top + 4} className="fill-ink-soft" fontSize="10">
          {formatPrice(geometry.max)}
        </text>
        <text x={8} y={height - pad.bottom} className="fill-ink-soft" fontSize="10">
          {formatPrice(geometry.min)}
        </text>
        <path d={geometry.area} fill={color} opacity="0.12" />
        <path d={geometry.path} fill="none" stroke={color} strokeWidth="2" />
        {active && (
          <>
            <line
              x1={active.x}
              x2={active.x}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke="#8d9aab"
              strokeDasharray="3 3"
            />
            <circle cx={active.x} cy={active.y} r="3.5" fill={color} />
          </>
        )}
      </svg>
      {active && (
        <p className="mt-1 font-mono text-xs text-ink-soft">
          {valueLabel} {formatPrice(active.point.value)} · {active.point.t.slice(0, 16).replace("T", " ")}
        </p>
      )}
    </div>
  );
}

type MultiSeries = {
  key: string;
  color: string;
  points: Point[];
};

export function MultiLineChart({
  series,
  height = 260,
}: {
  series: MultiSeries[];
  height?: number;
}) {
  const width = 720;
  const pad = { top: 16, right: 12, bottom: 24, left: 44 };
  const usable = series.filter((item) => item.points.length >= 2);

  const geometry = useMemo(() => {
    if (!usable.length) return null;
    const values = usable.flatMap((item) => item.points.map((point) => point.value));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const times = usable.flatMap((item) =>
      item.points.map((point) => Date.parse(point.t)).filter((value) => !Number.isNaN(value)),
    );
    const timeMin = times.length ? Math.min(...times) : 0;
    const timeMax = times.length ? Math.max(...times) : 1;
    const timeSpan = timeMax - timeMin || 1;
    return usable.map((item) => {
      const coords = item.points.map((point, index) => {
        const parsed = Date.parse(point.t);
        const ratio = Number.isNaN(parsed)
          ? index / (item.points.length - 1)
          : (parsed - timeMin) / timeSpan;
        const x = pad.left + ratio * innerW;
        const y = pad.top + (1 - (point.value - min) / span) * innerH;
        return { x, y };
      });
      const path = coords
        .map((coord, index) => `${index === 0 ? "M" : "L"}${coord.x.toFixed(2)},${coord.y.toFixed(2)}`)
        .join(" ");
      return { ...item, path, min, max };
    });
  }, [height, usable]);

  if (!geometry) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-rule bg-paper-2 text-sm text-ink-soft"
        style={{ height }}
      >
        Add tickers to compare normalized performance
      </div>
    );
  }

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full">
        <text x={8} y={pad.top + 4} className="fill-ink-soft" fontSize="10">
          {geometry[0].max.toFixed(1)}
        </text>
        <text x={8} y={height - pad.bottom} className="fill-ink-soft" fontSize="10">
          {geometry[0].min.toFixed(1)}
        </text>
        {geometry.map((item) => (
          <path key={item.key} d={item.path} fill="none" stroke={item.color} strokeWidth="2" />
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-3 text-xs">
        {series.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-1.5 font-mono text-ink-soft">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
            {item.key}
          </span>
        ))}
      </div>
    </div>
  );
}

export const SERIES_COLORS = ["#d4a24c", "#3dbe7a", "#6ea8fe", "#e15b5b", "#c084fc"];

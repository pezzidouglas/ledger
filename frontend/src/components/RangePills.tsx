type RangePillsProps = {
  ranges: readonly string[];
  value: string;
  onChange: (value: string) => void;
};

export function RangePills({ ranges, value, onChange }: RangePillsProps) {
  return (
    <div className="flex flex-wrap gap-1">
      {ranges.map((range) => (
        <button
          key={range}
          type="button"
          onClick={() => onChange(range)}
          className={`rounded-md px-2 py-1 font-mono text-xs ${
            range === value
              ? "bg-gold text-paper"
              : "border border-rule text-ink-soft hover:text-ink"
          }`}
        >
          {range}
        </button>
      ))}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";

type FilterSelectProps = {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function FilterSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false);
  const [needle, setNeedle] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onDocumentClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, []);

  useEffect(() => {
    if (open) {
      setNeedle("");
      inputRef.current?.focus();
    }
  }, [open]);

  const filtered = useMemo(() => {
    const query = needle.trim().toLowerCase();
    const list = query
      ? options.filter((option) => option.toLowerCase().includes(query))
      : options;
    return list.slice(0, 250);
  }, [needle, options]);

  return (
    <div ref={rootRef} className="relative min-w-0">
      <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-ink-soft">
        {label}
      </label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-rule bg-paper px-3 text-left text-sm text-ink disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className={`truncate ${value ? "text-ink" : "text-ink-soft"}`}>
          {value || "Any"}
        </span>
        <span className="text-ink-soft">▾</span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-md border border-rule bg-paper shadow-lg">
          <input
            ref={inputRef}
            value={needle}
            onChange={(event) => setNeedle(event.target.value)}
            placeholder={`Filter ${label.toLowerCase()}…`}
            className="w-full border-b border-rule bg-paper-2 px-3 py-2 text-sm outline-none"
          />
          <ul className="max-h-64 overflow-y-auto py-1">
            <li>
              <button
                type="button"
                className="flex w-full px-3 py-1.5 text-left text-sm text-ink-soft hover:bg-paper-2"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                Any
              </button>
            </li>
            {filtered.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  className={`flex w-full px-3 py-1.5 text-left text-sm hover:bg-paper-2 ${
                    option === value ? "bg-paper-2 text-oxblood" : "text-ink"
                  }`}
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                >
                  {option}
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-3 py-2 text-sm text-ink-soft">No matches</li>
            )}
            {options.length > 250 && filtered.length === 250 && (
              <li className="px-3 py-2 text-xs text-ink-soft">
                Showing the first 250 matches. Type to narrow the list.
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

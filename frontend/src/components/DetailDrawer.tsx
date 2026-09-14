import { prettyLabel } from "../api";

type DetailDrawerProps = {
  open: boolean;
  symbol: string | null;
  loading: boolean;
  error: string | null;
  fields: Record<string, string | number | boolean | null> | null;
  onClose: () => void;
};

export function DetailDrawer({
  open,
  symbol,
  loading,
  error,
  fields,
  onClose,
}: DetailDrawerProps) {
  if (!open) return null;

  const entries = fields
    ? Object.entries(fields).filter(([, value]) => value !== null && value !== "")
    : [];

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="Close symbol details"
        className="absolute inset-0 bg-ink/30"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-full max-w-md flex-col border-l border-rule bg-paper shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-ink-soft">
              Symbol
            </p>
            <h2 className="font-mono text-xl text-ink">{symbol}</h2>
            {fields?.name && (
              <p className="mt-1 font-serif text-lg text-ink-soft">
                {String(fields.name)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-rule px-2 py-1 text-sm text-ink-soft hover:text-ink"
          >
            Close
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading && (
            <p className="text-sm text-ink-soft">Loading all available fields…</p>
          )}
          {error && <p className="text-sm text-oxblood">{error}</p>}
          {!loading && !error && (
            <dl className="space-y-3">
              {entries.map(([key, value]) => (
                <div key={key} className="border-b border-rule/70 pb-3">
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-ink-soft">
                    {prettyLabel(key)}
                  </dt>
                  <dd className="mt-1 break-words text-sm text-ink">
                    {key === "website" && typeof value === "string" ? (
                      <a
                        href={value}
                        target="_blank"
                        rel="noreferrer"
                        className="text-pine underline decoration-rule underline-offset-2"
                      >
                        {value}
                      </a>
                    ) : (
                      String(value)
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </aside>
    </div>
  );
}

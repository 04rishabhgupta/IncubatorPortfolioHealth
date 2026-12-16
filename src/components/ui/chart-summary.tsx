/** Screen-reader-only text version of a chart's data (charts are visual-only otherwise). */
export function ChartSummary({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="sr-only">
      <p>{label}</p>
      <ul>
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

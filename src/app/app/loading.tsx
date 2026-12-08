export default function Loading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-64 rounded bg-beton-200" />
      <div className="h-4 w-96 max-w-full rounded bg-beton-200" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-xl bg-beton-200/70" />)}</div>
      <div className="h-64 rounded-xl bg-beton-200/60" />
    </div>
  );
}

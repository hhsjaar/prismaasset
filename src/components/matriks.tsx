import { cx } from "@/components/ui";

const fmt = (v: number) => {
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
  const inv = 1 / v;
  if (Math.abs(inv - Math.round(inv)) < 1e-9) return `1/${Math.round(inv)}`;
  return v.toFixed(3);
};

export function MatriksTabel({ labels, A }: { labels: string[]; A: number[][] }) {
  const jumlah = labels.map((_, c) => A.reduce((s, r) => s + r[c], 0));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-center text-xs tabular-nums">
        <thead>
          <tr><th className="p-1.5" />{labels.map((l) => <th key={l} className="p-1.5 font-semibold text-beton-600">{l}</th>)}</tr>
        </thead>
        <tbody>
          {A.map((r, i) => (
            <tr key={i}>
              <th className="p-1.5 text-left font-semibold text-beton-600">{labels[i]}</th>
              {r.map((v, j) => <td key={j} className={cx("border border-beton-100 p-1.5", i === j && "bg-beton-50 text-beton-400")}>{fmt(v)}</td>)}
            </tr>
          ))}
          <tr className="font-semibold"><th className="p-1.5 text-left text-beton-600">Σ</th>{jumlah.map((v, j) => <td key={j} className="p-1.5">{v.toFixed(3)}</td>)}</tr>
        </tbody>
      </table>
    </div>
  );
}

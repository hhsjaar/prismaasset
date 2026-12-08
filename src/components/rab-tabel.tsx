import { Badge, cx } from "@/components/ui";
import { angka, rupiah } from "@/lib/format";
import type { RabItem } from "@/lib/rab-data";

export function RabTabel({ items, cetak }: { items: RabItem[]; cetak?: boolean }) {
  const grup = new Map<string, RabItem[]>();
  items.forEach((i) => grup.set(i.kelompok_snapshot ?? "Lainnya", [...(grup.get(i.kelompok_snapshot ?? "Lainnya") ?? []), i]));
  let no = 0;
  return (
    <div className="overflow-x-auto">
      <table className={cx("w-full min-w-[720px] border-collapse text-sm", cetak && "text-[11px]")}>
        <thead>
          <tr className="bg-zaitun-900 text-left text-white print:bg-beton-200 print:text-black">
            <th className="w-10 px-3 py-2">No</th><th className="px-3 py-2">Uraian pekerjaan</th><th className="px-3 py-2 text-right">Volume</th>
            <th className="px-3 py-2">Sat</th><th className="px-3 py-2 text-right">Harga satuan</th><th className="px-3 py-2 text-right">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          {[...grup.entries()].map(([g, rows], gi) => {
            const sub = rows.reduce((s, r) => s + Number(r.jumlah_biaya ?? 0), 0);
            return (
              <FragmentGrup key={g}>
                <tr className="bg-beton-100">
                  <td className="px-3 py-2 font-bold">{String.fromCharCode(65 + (gi % 26))}</td>
                  <td colSpan={5} className="px-3 py-2 font-semibold text-zaitun-900">{g}</td>
                </tr>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-beton-100 align-top">
                    <td className="px-3 py-1.5 text-beton-500">{++no}</td>
                    <td className="px-3 py-1.5">
                      {r.uraian_snapshot}
                      {!cetak && r.rincian_ahsp?.formula && <span className="block text-xs text-beton-500">Volume: {r.rincian_ahsp.formula}</span>}
                      {!r.lengkap && <span className="mt-0.5 block"><Badge tone="merah">Belum lengkap{r.rincian_ahsp?.kurang?.length ? `: ${r.rincian_ahsp.kurang.join(", ")}` : Number(r.volume_snapshot) <= 0 ? ": volume 0" : ""}</Badge></span>}
                      {!cetak && r.rincian_ahsp?.koef?.length ? (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-xs text-zaitun-700">Rincian AHSP</summary>
                          <table className="mt-1 w-full text-xs">
                            <tbody>
                              {r.rincian_ahsp.koef.map((k) => (
                                <tr key={k.kode_sd} className="text-beton-600">
                                  <td className="pr-2">{k.kode_sd}</td><td className="pr-2">{k.nama}</td><td className="pr-2 text-right tabular-nums">{angka(k.koefisien, 4)} {k.satuan}</td>
                                  <td className="pr-2 text-right tabular-nums">{k.harga === null ? "—" : rupiah(k.harga)}</td>
                                  <td className="text-right tabular-nums">{k.harga === null ? "—" : rupiah(k.koefisien * k.harga, 2)}</td>
                                </tr>
                              ))}
                              <tr className="font-semibold"><td colSpan={4} className="pt-1">BL (tenaga {rupiah(r.rincian_ahsp.tenaga)} · bahan {rupiah(r.rincian_ahsp.bahan)} · alat {rupiah(r.rincian_ahsp.alat)})</td><td className="pt-1 text-right">{rupiah(r.rincian_ahsp.bl, 2)}</td></tr>
                              <tr className="font-semibold"><td colSpan={4}>BTL = BL × {r.rincian_ahsp.bu}%</td><td className="text-right">{rupiah((r.rincian_ahsp.bl * r.rincian_ahsp.bu) / 100, 2)}</td></tr>
                            </tbody>
                          </table>
                        </details>
                      ) : null}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{angka(r.volume_snapshot, 3)}</td>
                    <td className="px-3 py-1.5">{r.satuan_snapshot}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{r.harga_satuan_snapshot === null ? "—" : rupiah(r.harga_satuan_snapshot, 2)}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{r.jumlah_biaya === null ? "—" : rupiah(r.jumlah_biaya)}</td>
                  </tr>
                ))}
                <tr className="border-b-2 border-beton-200">
                  <td colSpan={5} className="px-3 py-1.5 text-right text-xs font-semibold text-beton-600">Subjumlah {String.fromCharCode(65 + (gi % 26))}</td>
                  <td className="px-3 py-1.5 text-right font-semibold tabular-nums">{rupiah(sub)}</td>
                </tr>
              </FragmentGrup>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FragmentGrup({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function RabRingkasan({ rab, batas }: { rab: Record<string, number | string | null>; batas: { persen: number; tingkat: string; dasar: string } | null }) {
  const rasio = rab.rasio_biaya === null ? null : Number(rab.rasio_biaya);
  const lewat = batas && rasio !== null && rasio > batas.persen;
  const baris: [string, string, boolean?][] = [
    ["Jumlah biaya pekerjaan (termasuk BU " + angka(rab.bu_persen_snapshot) + "%)", rupiah(rab.subtotal)],
    [`PPN ${angka(rab.tarif_pajak_snapshot)}% × DPP ${angka(Number(rab.dpp_faktor_snapshot) * 12, 0)}/12`, rupiah(rab.nilai_pajak)],
    ["TOTAL RAB", rupiah(rab.total_rab), true],
  ];
  return (
    <div className="space-y-3">
      <table className="w-full text-sm">
        <tbody>
          {baris.map(([k, v, b]) => (
            <tr key={k} className={cx("border-b border-beton-100", b && "bg-zaitun-900 text-white print:bg-beton-200 print:text-black")}>
              <td className={cx("px-3 py-2", b && "font-bold")}>{k}</td>
              <td className={cx("px-3 py-2 text-right tabular-nums", b && "font-bold")}>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="rounded-lg border border-beton-200 p-3 text-sm">
        <p>
          Rasio terhadap HSBGN × luas: <b className="tabular-nums">{rasio === null ? "—" : `${angka(rasio, 3)}%`}</b>
          <span className="text-beton-500"> ({rupiah(rab.hsbgn_snapshot)}/m² × {angka(rab.luas_snapshot)} m²)</span>
        </p>
        {batas && (
          <p className={cx("mt-1", lewat ? "font-semibold text-red-700" : "text-emerald-700")}>
            Batas biaya perawatan {batas.tingkat.toLowerCase()} ({batas.dasar}): maks. {batas.persen}% — {lewat ? "MELEBIHI batas, perlu kajian/penanganan sebagai rehabilitasi." : "dalam batas."}
          </p>
        )}
      </div>
    </div>
  );
}

"use client";
import { useMemo, useState } from "react";
import { ActionForm, Submit } from "@/components/form";
import { Badge, cx } from "@/components/ui";
import { BATAS_CR, SKALA_SAATY, bentukMatriks, daftarPasangan, hitungAHP, matriksLengkap, type Pasangan } from "@/lib/ahp";
import type { ActionState } from "@/lib/types";

/** nilai bertanda: >1 → elemen kiri lebih penting, <-1 → elemen kanan lebih penting, 1 → sama */
type Nilai = Record<string, number>;

const OPSI = [9, 8, 7, 6, 5, 4, 3, 2, 1, -2, -3, -4, -5, -6, -7, -8, -9];

export function PairwiseForm({
  labels, ids, awal, action, hidden, terkunci, judulKiri = "Lebih penting", catatan,
}: {
  labels: string[];
  ids: number[];
  awal: Pasangan[];
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  hidden: Record<string, string | number>;
  terkunci?: boolean;
  judulKiri?: string;
  catatan?: string;
}) {
  const n = labels.length;
  const init: Nilai = {};
  awal.forEach((p) => (init[`${p.i}-${p.j}`] = p.penyebut === 1 ? p.pembilang : -p.penyebut));
  const [nilai, setNilai] = useState<Nilai>(init);
  const pasangan = daftarPasangan(n);

  const hasil = useMemo(() => {
    const ps: Pasangan[] = Object.entries(nilai).map(([k, v]) => {
      const [i, j] = k.split("-").map(Number);
      return { i, j, pembilang: v >= 1 ? v : 1, penyebut: v >= 1 ? 1 : -v };
    });
    const A = bentukMatriks(n, ps);
    return matriksLengkap(A) ? { A, r: hitungAHP(A) } : { A, r: null };
  }, [nilai, n]);

  const terisi = pasangan.filter(([i, j]) => nilai[`${i}-${j}`] !== undefined).length;
  const data = JSON.stringify(
    Object.entries(nilai).map(([k, v]) => {
      const [i, j] = k.split("-").map(Number);
      return { i: ids[i], j: ids[j], pembilang: v >= 1 ? v : 1, penyebut: v >= 1 ? 1 : -v };
    }),
  );

  return (
    <ActionForm action={action} className="space-y-5">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <input type="hidden" name="data" value={data} />
      {catatan && <p className="text-sm text-beton-600">{catatan}</p>}
      <div className="space-y-2">
        {pasangan.map(([i, j]) => {
          const v = nilai[`${i}-${j}`];
          return (
            <div key={`${i}-${j}`} className="rounded-lg border border-beton-200 p-3">
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span className={cx("min-w-0 flex-1 truncate font-medium", v !== undefined && v > 1 && "text-zaitun-800")}>{labels[i]}</span>
                <span className="text-xs text-beton-400">vs</span>
                <span className={cx("min-w-0 flex-1 truncate text-right font-medium", v !== undefined && v < -1 && "text-zaitun-800")}>{labels[j]}</span>
              </div>
              <div className="grid grid-cols-[repeat(17,minmax(0,1fr))] gap-0.5">
                {OPSI.map((o) => {
                  const aktif = v === o;
                  const angkaTampil = Math.abs(o);
                  return (
                    <button
                      key={o}
                      type="button"
                      disabled={terkunci}
                      title={o === 1 ? "Sama penting" : `${o > 0 ? labels[i] : labels[j]} — ${SKALA_SAATY[angkaTampil - 1].arti.toLowerCase()}`}
                      onClick={() => setNilai((p) => ({ ...p, [`${i}-${j}`]: o }))}
                      className={cx(
                        "h-8 rounded text-[11px] font-semibold tabular-nums transition sm:h-9 sm:text-xs",
                        aktif ? (o === 1 ? "bg-beton-700 text-white" : "bg-zaitun-800 text-white") : o === 1 ? "bg-beton-200 text-beton-700 hover:bg-beton-300" : "bg-beton-100 text-beton-600 hover:bg-zaitun-100",
                        terkunci && "cursor-not-allowed opacity-70",
                      )}
                    >
                      {angkaTampil}
                    </button>
                  );
                })}
              </div>
              <div className="mt-1 flex justify-between text-[10px] uppercase tracking-wide text-beton-400">
                <span>← {judulKiri}</span><span>Sama</span><span>{judulKiri} →</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg bg-beton-50 p-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">Pratinjau</span>
          <Badge tone="biru">{terisi}/{pasangan.length} pasangan</Badge>
          {hasil.r && (
            <>
              <Badge tone="netral">λmaks {hasil.r.lambdaMaks.toFixed(4)}</Badge>
              <Badge tone="netral">CI {hasil.r.ci.toFixed(4)}</Badge>
              <Badge tone={hasil.r.konsisten ? "hijau" : "merah"}>CR {hasil.r.cr.toFixed(4)} {hasil.r.konsisten ? "≤" : ">"} {BATAS_CR}</Badge>
            </>
          )}
        </div>
        {hasil.r && (
          <div className="mt-3 space-y-1.5">
            {labels.map((l, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <span className="w-40 shrink-0 truncate sm:w-56">{l}</span>
                <div className="h-2 flex-1 rounded-full bg-beton-200"><div className="h-full rounded-full bg-aksen-500" style={{ width: `${hasil.r!.bobot[i] * 100}%` }} /></div>
                <span className="tabular w-16 text-right">{(hasil.r!.bobot[i] * 100).toFixed(2)}%</span>
              </div>
            ))}
          </div>
        )}
        {hasil.r && !hasil.r.konsisten && <p className="mt-2 text-xs text-red-600">Penilaian belum konsisten. Tinjau kembali pasangan yang bertentangan sebelum disimpan sebagai final.</p>}
      </div>
      {!terkunci && <Submit>Simpan penilaian</Submit>}
    </ActionForm>
  );
}

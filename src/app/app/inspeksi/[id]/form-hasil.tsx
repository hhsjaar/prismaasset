"use client";
import { useMemo, useState } from "react";
import { ActionForm, Submit } from "@/components/form";
import { Field, Select } from "@/components/ui";
import { tambahHasil } from "../actions";

type Area = { id: number; kode_area: string; nama_area: string };
type Ruang = { id: number; id_area: number; kode_ruang: string; nama_ruang: string };
type Komp = { id: number; kode: string; kelompok: string; nama_komponen: string };

export function FormHasil({ idInspeksi, area, ruang, komponen }: { idInspeksi: number; area: Area[]; ruang: Ruang[]; komponen: Komp[] }) {
  const [idArea, setIdArea] = useState<number>(area[0]?.id ?? 0);
  const [pilih, setPilih] = useState<Set<number>>(new Set());
  const ruangArea = ruang.filter((r) => r.id_area === idArea);
  const kelompok = useMemo(() => {
    const m = new Map<string, Komp[]>();
    komponen.forEach((k) => m.set(k.kelompok, [...(m.get(k.kelompok) ?? []), k]));
    return [...m.entries()];
  }, [komponen]);
  const toggle = (id: number) => setPilih((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  if (!area.length) return <p className="p-5 text-sm text-beton-500">Gedung belum memiliki area. Admin perlu menambahkan area pada data gedung.</p>;
  return (
    <ActionForm action={tambahHasil} onSuccess={() => setPilih(new Set())} className="space-y-4 p-5">
      <input type="hidden" name="id_inspeksi" value={idInspeksi} />
      <Field label="Area" required>
        <Select name="id_area" value={idArea} onChange={(e) => setIdArea(Number(e.target.value))}>
          {area.map((a) => <option key={a.id} value={a.id}>{a.kode_area} · {a.nama_area}</option>)}
        </Select>
      </Field>
      <Field label="Ruang (opsional)">
        <Select name="id_ruang" defaultValue="" key={idArea}>
          <option value="">— seluruh area —</option>
          {ruangArea.map((r) => <option key={r.id} value={r.id}>{r.kode_ruang} · {r.nama_ruang}</option>)}
        </Select>
      </Field>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-beton-600">Komponen diperiksa</span>
          <button type="button" className="text-xs font-medium text-biru-700 hover:underline" onClick={() => setPilih(pilih.size === komponen.length ? new Set() : new Set(komponen.map((k) => k.id)))}>
            {pilih.size === komponen.length ? "Kosongkan" : "Pilih semua"}
          </button>
        </div>
        <div className="max-h-72 space-y-3 overflow-y-auto rounded-lg border border-beton-200 p-3">
          {kelompok.map(([kel, ks]) => (
            <div key={kel}>
              <p className="mb-1 text-xs font-semibold text-biru-800">{kel}</p>
              {ks.map((k) => (
                <label key={k.id} className="flex items-start gap-2 py-0.5 text-sm">
                  <input type="checkbox" name="id_komponen" value={k.id} checked={pilih.has(k.id)} onChange={() => toggle(k.id)} className="mt-0.5 size-4 accent-biru-700" />
                  <span>{k.nama_komponen}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Field label="Status awal">
        <Select name="status_pemeriksaan" defaultValue="belum_diperiksa">
          <option value="belum_diperiksa">Belum diperiksa</option>
          <option value="tidak_rusak">Tidak rusak</option>
          <option value="rusak">Rusak</option>
        </Select>
      </Field>
      <Submit className="w-full">Tambah ke daftar ({pilih.size})</Submit>
    </ActionForm>
  );
}

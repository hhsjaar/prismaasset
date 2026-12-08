"use client";
import { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { btn, Input, Select } from "@/components/ui";
import { simpanFoto } from "../../../actions";

async function kecilkan(file: File, maks = 1600): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return file;
  const skala = Math.min(1, maks / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * skala);
  c.height = Math.round(img.height * skala);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob((b) => r(b ?? file), "image/jpeg", 0.82));
}

export function UnggahFoto({ idInspeksi, idTemuan }: { idInspeksi: number; idTemuan: number }) {
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const ket = useRef<HTMLInputElement>(null);
  const jenis = useRef<HTMLSelectElement>(null);
  const file = useRef<HTMLInputElement>(null);

  async function unggah(files: FileList | null) {
    if (!files?.length) return;
    setSibuk(true);
    setPesan(null);
    const sb = createClient();
    try {
      for (const f of Array.from(files)) {
        const blob = await kecilkan(f);
        const path = `inspeksi/${idInspeksi}/temuan/${idTemuan}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error } = await sb.storage.from("prisma").upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (error) throw new Error(error.message);
        const r = await simpanFoto({ id_inspeksi: idInspeksi, id_temuan: idTemuan, path, keterangan: ket.current?.value ?? "", jenis: jenis.current?.value ?? "kondisi_awal" });
        if (r?.error) throw new Error(r.error);
      }
      setPesan("Foto berhasil diunggah.");
      if (ket.current) ket.current.value = "";
    } catch (e) {
      setPesan(`Gagal mengunggah: ${e instanceof Error ? e.message : e}`);
    } finally {
      setSibuk(false);
      if (file.current) file.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_160px]">
        <Input ref={ket} placeholder="Keterangan foto (opsional)" />
        <Select ref={jenis} defaultValue="kondisi_awal">
          <option value="kondisi_awal">Kondisi awal</option><option value="detail">Detail</option><option value="lainnya">Lainnya</option>
        </Select>
      </div>
      <label className={btn("outline", "md", "w-full cursor-pointer")}>
        {sibuk ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
        {sibuk ? "Mengunggah…" : "Ambil / pilih foto"}
        <input ref={file} type="file" accept="image/*" capture="environment" multiple className="hidden" disabled={sibuk} onChange={(e) => unggah(e.target.files)} />
      </label>
      {pesan && <p className="text-sm text-beton-600">{pesan}</p>}
    </div>
  );
}

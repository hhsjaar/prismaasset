"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { jalankan, pesanDb } from "@/lib/aksi";
import { num, str } from "@/lib/format";
import type { ActionState } from "@/lib/types";

const P = (id: FormDataEntryValue | number | null) => [`/app/inspeksi/${id}`];

// ---------------- inspeksi ----------------
export async function buatInspeksi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { data: u } = await s.auth.getUser();
  const { data: p } = await s.from("pengguna").select("peran").eq("id", u.user?.id ?? "").maybeSingle();
  if (p?.peran !== "user") return { error: "Inspeksi baru hanya dapat dibuat oleh Operator." };
  const { data, error } = await s
    .from("inspeksi")
    .insert({
      id_gedung: num(fd.get("id_gedung")),
      id_pembuat: u.user?.id,
      id_teknisi: str(fd.get("id_teknisi")),
      id_periode: num(fd.get("id_periode")),
      tanggal: str(fd.get("tanggal")),
      jenis_inspeksi: str(fd.get("jenis_inspeksi")) ?? "berkala",
      catatan: str(fd.get("catatan")),
    })
    .select("id")
    .single();
  if (error) return { error: pesanDb(error) };
  redirect(`/app/inspeksi/${data.id}`);
}

export async function ubahInspeksi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = Number(fd.get("id"));
  const patch: Record<string, unknown> = {};
  for (const k of ["status", "id_teknisi", "catatan", "jenis_inspeksi", "tanggal"]) if (fd.has(k)) patch[k] = str(fd.get(k));
  if (fd.has("id_periode")) patch.id_periode = num(fd.get("id_periode"));
  return jalankan(() => s.from("inspeksi").update(patch).eq("id", id), ["/app/inspeksi"]);
}

export async function hapusInspeksi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { error } = await s.from("inspeksi").delete().eq("id", Number(fd.get("id")));
  if (error) return { error: pesanDb(error) };
  redirect("/app/inspeksi");
}

// ---------------- hasil pemeriksaan ----------------
export async function tambahHasil(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = Number(fd.get("id_inspeksi"));
  const komponen = fd.getAll("id_komponen").map(Number).filter(Boolean);
  if (!komponen.length) return { error: "Pilih minimal satu komponen." };
  const id_area = num(fd.get("id_area"));
  const id_ruang = num(fd.get("id_ruang"));
  const status = str(fd.get("status_pemeriksaan")) ?? "belum_diperiksa";
  const { data: ada } = await s.from("hasil_pemeriksaan").select("id_komponen,id_ruang").eq("id_inspeksi", id).eq("id_area", id_area!);
  const baru = komponen.filter((k) => !(ada ?? []).some((a) => a.id_komponen === k && (a.id_ruang ?? null) === id_ruang));
  if (!baru.length) return { error: "Semua komponen terpilih sudah tercatat pada lokasi ini." };
  return jalankan(
    () => s.from("hasil_pemeriksaan").insert(baru.map((k) => ({ id_inspeksi: id, id_area, id_ruang, id_komponen: k, status_pemeriksaan: status }))),
    P(id),
    `${baru.length} komponen ditambahkan ke daftar pemeriksaan.`,
  );
}

export async function ubahHasil(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const status = String(fd.get("status_pemeriksaan"));
  const alasan = str(fd.get("alasan"));
  if (["tidak_berlaku", "tidak_dapat_diperiksa"].includes(status) && !alasan) return { error: "Status ini wajib disertai alasan." };
  return jalankan(
    () =>
      s.from("hasil_pemeriksaan").update({
        status_pemeriksaan: status,
        alasan,
        kesesuaian_rencana: str(fd.get("kesesuaian_rencana")) ?? "tidak_diketahui",
        catatan: str(fd.get("catatan")),
        waktu_pemeriksaan: new Date().toISOString(),
      }).eq("id", Number(fd.get("id"))),
    P(fd.get("id_inspeksi")),
  );
}

export async function hapusHasil(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(() => s.from("hasil_pemeriksaan").delete().eq("id", Number(fd.get("id"))), P(fd.get("id_inspeksi")), "Dihapus.");
}

// ---------------- temuan ----------------
export async function tambahTemuan(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = fd.get("id_inspeksi");
  const asli = num(fd.get("nilai_asli"));
  const rusak = num(fd.get("nilai_rusak"));
  if (rusak !== null && asli !== null && rusak > asli) return { error: "Nilai rusak tidak boleh melebihi nilai total komponen." };
  const { data, error } = await s
    .from("temuan")
    .insert({
      id_hasil: num(fd.get("id_hasil")),
      id_jenis: num(fd.get("id_jenis")),
      id_tingkat: num(fd.get("id_tingkat")),
      keterangan: str(fd.get("keterangan")),
      dugaan_penyebab: str(fd.get("dugaan_penyebab")),
      catatan_teknisi: str(fd.get("catatan_teknisi")),
      indikasi_struktural: fd.get("indikasi_struktural") === "on",
      status_cakupan: str(fd.get("status_cakupan")) ?? "dalam_cakupan",
    })
    .select("id")
    .single();
  if (error) return { error: pesanDb(error) };
  if (rusak !== null) {
    const { error: e2 } = await s.from("pengukuran_temuan").insert({
      id_temuan: data.id,
      nama_dimensi: str(fd.get("nama_dimensi")) ?? "luas",
      nilai_asli: asli,
      nilai_rusak: rusak,
      satuan: str(fd.get("satuan")) ?? "m2",
      metode_ukur: str(fd.get("metode_ukur")),
    });
    if (e2) return { error: `Temuan tersimpan, tetapi pengukuran gagal: ${pesanDb(e2)}` };
  }
  redirect(`/app/inspeksi/${id}/temuan/${data.id}`);
}

export async function ubahTemuan(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () =>
      s.from("temuan").update({
        id_jenis: num(fd.get("id_jenis")),
        id_tingkat: num(fd.get("id_tingkat")),
        keterangan: str(fd.get("keterangan")),
        dugaan_penyebab: str(fd.get("dugaan_penyebab")),
        catatan_teknisi: str(fd.get("catatan_teknisi")),
        indikasi_struktural: fd.get("indikasi_struktural") === "on",
        status_cakupan: str(fd.get("status_cakupan")) ?? "dalam_cakupan",
        ...(fd.has("status_validasi") ? { status_validasi: str(fd.get("status_validasi")) } : {}),
      }).eq("id", Number(fd.get("id"))),
    P(fd.get("id_inspeksi")),
  );
}

export async function hapusTemuan(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { data: foto } = await s.from("foto_temuan").select("path_file").eq("id_temuan", Number(fd.get("id")));
  const { error } = await s.from("temuan").delete().eq("id", Number(fd.get("id")));
  if (error) return { error: pesanDb(error) };
  if (foto?.length) await s.storage.from("prisma").remove(foto.map((f) => f.path_file));
  redirect(`/app/inspeksi/${fd.get("id_inspeksi")}/temuan`);
}

export async function tambahPengukuran(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () =>
      s.from("pengukuran_temuan").insert({
        id_temuan: num(fd.get("id_temuan")),
        nama_dimensi: str(fd.get("nama_dimensi")),
        nilai_asli: num(fd.get("nilai_asli")),
        nilai_rusak: num(fd.get("nilai_rusak")),
        satuan: str(fd.get("satuan")) ?? ({ luas: "m2", panjang: "m", jumlah: "bh", volume: "m3" } as Record<string, string>)[String(fd.get("nama_dimensi"))] ?? "m2",
        metode_ukur: str(fd.get("metode_ukur")),
        keterangan: str(fd.get("keterangan")),
      }),
    P(fd.get("id_inspeksi")),
    "Pengukuran ditambahkan; persentase kerusakan diperbarui.",
  );
}

export async function hapusPengukuran(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(() => s.from("pengukuran_temuan").delete().eq("id", Number(fd.get("id"))), P(fd.get("id_inspeksi")), "Dihapus.");
}

export async function simpanFoto(input: { id_inspeksi: number; id_temuan: number; path: string; keterangan: string; jenis: string }): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () => s.from("foto_temuan").insert({ id_temuan: input.id_temuan, path_file: input.path, keterangan: input.keterangan || null, jenis_foto: input.jenis }),
    P(input.id_inspeksi),
    "Foto diunggah.",
  );
}

export async function hapusFoto(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { data } = await s.from("foto_temuan").select("path_file").eq("id", Number(fd.get("id"))).single();
  return jalankan(async () => {
    const r = await s.from("foto_temuan").delete().eq("id", Number(fd.get("id")));
    if (!r.error && data) await s.storage.from("prisma").remove([data.path_file]);
    return r;
  }, P(fd.get("id_inspeksi")), "Foto dihapus.");
}

// ---------------- rencana penanganan ----------------
export async function buatRencana(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_temuan = Number(fd.get("id_temuan"));
  const kode = str(fd.get("kode_metode"));
  const [{ data: ada }, { data: m }] = await Promise.all([
    s.from("rencana_penanganan").select("versi").eq("id_temuan", id_temuan).order("versi", { ascending: false }).limit(1),
    s.from("metode").select("nama_metode,langkah_kerja,estimasi_waktu,kompetensi").eq("kode_metode", kode ?? "").maybeSingle(),
  ]);
  const { data: rp, error } = await s
    .from("rencana_penanganan")
    .insert({
      id_temuan,
      versi: (ada?.[0]?.versi ?? 0) + 1,
      kode_metode: kode,
      analisis_kerusakan: str(fd.get("analisis_kerusakan")),
      langkah_perbaikan: str(fd.get("langkah_perbaikan")) ?? m?.langkah_kerja ?? null,
      estimasi_waktu: str(fd.get("estimasi_waktu")) ?? m?.estimasi_waktu ?? null,
      jumlah_teknisi: num(fd.get("jumlah_teknisi")),
      kompetensi: str(fd.get("kompetensi")) ?? m?.kompetensi ?? null,
      id_teknisi: str(fd.get("id_teknisi")),
    })
    .select("id")
    .single();
  if (error) return { error: pesanDb(error) };
  const qto = new FormData();
  qto.set("id_rencana", String(rp.id));
  qto.set("id_inspeksi", String(fd.get("id_inspeksi")));
  const r = await susunQTO({}, qto);
  return jalankan(async () => ({ error: null }), P(fd.get("id_inspeksi")), `Rencana disimpan. ${r?.message ?? r?.error ?? ""}`);
}

export async function ubahRencana(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const patch: Record<string, unknown> = {};
  for (const k of ["analisis_kerusakan", "langkah_perbaikan", "estimasi_waktu", "kompetensi", "status_validasi", "masukan_teknisi"]) if (fd.has(k)) patch[k] = str(fd.get(k));
  if (fd.has("jumlah_teknisi")) patch.jumlah_teknisi = num(fd.get("jumlah_teknisi"));
  if (fd.has("kode_metode")) patch.kode_metode = str(fd.get("kode_metode"));
  return jalankan(() => s.from("rencana_penanganan").update(patch).eq("id", Number(fd.get("id"))), P(fd.get("id_inspeksi")));
}

export async function hapusRencana(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(() => s.from("rencana_penanganan").delete().eq("id", Number(fd.get("id"))), P(fd.get("id_inspeksi")), "Rencana dihapus.");
}

// ---------------- QTO ----------------
/** Bentuk QTO dari item-item metode: Q = D × f, D diambil dari pengukuran temuan sesuai dasar volume. */
export async function susunQTO(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_rencana = Number(fd.get("id_rencana"));
  const { data: rp } = await s.from("rencana_penanganan").select("id,id_temuan,kode_metode").eq("id", id_rencana).single();
  if (!rp?.kode_metode) return { error: "Pilih metode penanganan terlebih dahulu." };
  const [{ data: mi }, { data: ukur }, { data: ada }] = await Promise.all([
    s.from("metode_item").select("id,id_item,dasar_volume,faktor,catatan,item_pekerjaan(satuan,uraian)").eq("kode_metode", rp.kode_metode).order("urutan"),
    s.from("pengukuran_temuan").select("id,nama_dimensi,nilai_rusak,satuan").eq("id_temuan", rp.id_temuan),
    s.from("qto_item").select("id_metode_item").eq("id_rencana", id_rencana),
  ]);
  if (!mi?.length) return { error: "Metode ini tidak memiliki item pekerjaan (mis. kajian teknis lanjutan) sehingga tidak dihitung dalam QTO." };
  const rows = mi
    .filter((m) => !(ada ?? []).some((a) => a.id_metode_item === m.id))
    .map((m) => {
      const it = m.item_pekerjaan as unknown as { satuan: string; uraian: string };
      const u = (ukur ?? []).find((x) => x.nama_dimensi === m.dasar_volume);
      const manual = m.dasar_volume === "manual" || !u;
      return {
        id_rencana,
        id_item: m.id_item,
        id_metode_item: m.id,
        id_pengukuran: manual ? null : u!.id,
        sumber_volume: manual ? "manual" : "pengukuran",
        dimensi_dasar: manual ? 0 : Number(u!.nilai_rusak),
        faktor: Number(m.faktor),
        satuan: it.satuan,
        formula_volume: manual ? null : `${m.dasar_volume} rusak ${u!.nilai_rusak} ${u!.satuan} × ${m.faktor}`,
        keterangan: manual ? `Perlu input dimensi manual${m.catatan ? `: ${m.catatan}` : ""}` : m.catatan,
      };
    });
  if (!rows.length) return { ok: true, message: "Seluruh item metode sudah ada pada QTO." };
  return jalankan(() => s.from("qto_item").insert(rows), P(fd.get("id_inspeksi")), `${rows.length} baris QTO disusun. Lengkapi dimensi yang bertanda manual.`);
}

/** Dimensi dari pengukuran yang dipilih; bila tidak dipilih, dari angka yang diisi. */
async function dimensiQTO(s: Awaited<ReturnType<typeof createClient>>, fd: FormData) {
  const idUkur = num(fd.get("id_pengukuran"));
  const ket = str(fd.get("keterangan"));
  if (idUkur) {
    const { data: u } = await s.from("pengukuran_temuan").select("nama_dimensi,nilai_rusak,satuan").eq("id", idUkur).single();
    if (u) return { id_pengukuran: idUkur, sumber_volume: "pengukuran", dimensi_dasar: Number(u.nilai_rusak), keterangan: `Dari pengukuran ${u.nama_dimensi} rusak ${u.nilai_rusak} ${u.satuan}` };
  }
  return { id_pengukuran: null, sumber_volume: "manual", dimensi_dasar: num(fd.get("dimensi_dasar")), keterangan: ket ?? "Hasil ukur lapangan" };
}

export async function simpanQTO(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const d = await dimensiQTO(s, fd);
  const faktor = num(fd.get("faktor"));
  if (d.dimensi_dasar === null || d.dimensi_dasar < 0) return { error: "Pilih pengukuran atau isi dimensi ≥ 0." };
  if (!faktor || faktor <= 0) return { error: "Faktor harus > 0." };
  return jalankan(
    () => s.from("qto_item").update({ ...d, faktor, formula_volume: null, status_validasi: str(fd.get("status_validasi")) ?? "draft" }).eq("id", Number(fd.get("id"))),
    P(fd.get("id_inspeksi")),
  );
}

export async function tambahQTO(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_item = num(fd.get("id_item"));
  const d = await dimensiQTO(s, fd);
  if (d.dimensi_dasar === null) return { error: "Pilih pengukuran atau isi dimensi." };
  const { data: it } = await s.from("item_pekerjaan").select("satuan").eq("id", id_item!).single();
  return jalankan(
    () => s.from("qto_item").insert({ ...d, id_rencana: num(fd.get("id_rencana")), id_item, faktor: num(fd.get("faktor")) ?? 1, satuan: it?.satuan ?? "ls" }),
    P(fd.get("id_inspeksi")),
    "Item QTO ditambahkan.",
  );
}

export async function hapusQTO(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(() => s.from("qto_item").delete().eq("id", Number(fd.get("id"))), P(fd.get("id_inspeksi")), "Dihapus.");
}

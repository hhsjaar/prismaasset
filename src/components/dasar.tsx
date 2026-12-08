/** Dasar regulasi & rumus tiap perhitungan. Hanya cantumkan yang benar-benar ada di sumbernya. */
const DASAR = {
  tingkat: {
    rumus: ["Persentase kerusakan = nilai rusak / nilai total × 100%"],
    acuan: [
      "PP 16/2021: kerusakan digolongkan ringan, sedang, dan berat.",
      "Permen PU 24/2008: ringan = terutama komponen non-struktural; sedang = sebagian komponen non-struktural dan/atau struktural; berat = sebagian besar komponen. Karena itu temuan struktural minimal disarankan sedang.",
      "Buku Panduan Identifikasi dan Verifikasi Kerusakan (sekolah/madrasah): ringan ≤ 30%, sedang > 30–45%, berat > 45%.",
      "Permen PU 24/2008: biaya perawatan paling banyak 35% (ringan), 45% (sedang), 65% (berat) dari harga satuan tertinggi bangunan baru.",
      "PP 16/2021: untuk bangunan gedung negara, kerusakan ringan paling banyak 30%. PRISMA menerapkannya pada gedung berjenis rumah negara.",
    ],
    catatan: "Ambang 30% / 45% diambil dari panduan untuk bangunan sekolah, bukan pasal peraturan, dan di sini diterapkan per komponen. Perlu divalidasi pakar.",
  },
  ahp: {
    rumus: ["w = rata-rata baris matriks ternormalisasi (skala 1–9)", "CI = (λmaks − n) / (n − 1)", "CR = CI / RI, diterima bila ≤ 0,10", "Skor global Sᵢ = Σ Wⱼ × wᵢⱼ"],
    acuan: ["T. L. Saaty, The Analytic Hierarchy Process.", "Beberapa pakar digabung dengan rata-rata geometrik.", "Urutan bobot awal: keamanan, pengaruh konstruksi, waktu, biaya, estetika. Keselamatan didahulukan; urutan lengkapnya pertimbangan aplikasi."],
    catatan: "Bobot awal dan skor otomatis adalah tafsiran aplikasi, bukan ketentuan regulasi, dan belum divalidasi pakar.",
  },
  qto: {
    rumus: ["Q = D × f  (D = dimensi hasil ukur, f = faktor item pada metode)"],
    acuan: ["Permen PUPR 8/2023: pedoman penyusunan perkiraan biaya pekerjaan konstruksi.", "SE DJBK 47/SE/Dk/2026 Lampiran VI: AHSP bidang Cipta Karya."],
    catatan: "Pemetaan metode ke item pekerjaan sebagian masih berstatus usulan (lihat Data Acuan).",
  },
  rab: {
    rumus: ["HSP = Σ (koefisien × harga dasar) × (1 + biaya umum & keuntungan)", "Subtotal = Σ (Q × HSP)", "Total = Subtotal + PPN", "Rasio = Total / (HSBGN × luas lantai) × 100%"],
    acuan: ["Permen PUPR 8/2023 Pasal 11: biaya tidak langsung 10%–15% dari biaya langsung.", "SE DJBK 47/SE/Dk/2026: koefisien AHSP.", "Perwal Kota Semarang: harga satuan dasar dan HSBGN.", "PMK 131/2024: dasar pengenaan PPN."],
  },
} as const;

export function Dasar({ k, className }: { k: keyof typeof DASAR; className?: string }) {
  const d: { rumus: readonly string[]; acuan: readonly string[]; catatan?: string } = DASAR[k];
  return (
    <details className={`rounded-xl border border-beton-200 bg-beton-50 px-4 py-2 text-xs text-beton-700 ${className ?? ""}`}>
      <summary className="cursor-pointer py-1 font-semibold text-coklat-800">Dasar regulasi & rumus</summary>
      <ul className="mt-2 space-y-1 font-mono">{d.rumus.map((x) => <li key={x}>{x}</li>)}</ul>
      <ul className="mt-2 list-disc space-y-1 pl-4">{d.acuan.map((x) => <li key={x}>{x}</li>)}</ul>
      {d.catatan && <p className="my-2 text-aksen-700">{d.catatan}</p>}
    </details>
  );
}

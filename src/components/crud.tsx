import { Pencil, Plus, Trash2 } from "lucide-react";
import { ActionForm, Submit } from "@/components/form";
import { Modal } from "@/components/modal";
import { Field, Input, Select, Textarea, cx, type BtnVar } from "@/components/ui";
import { ENTITAS, type Entitas, type KunciEntitas, type Opsi } from "@/lib/crud";
import { hapusData, simpanData } from "@/lib/crud-actions";

type Baris = Record<string, unknown>;
const pkJson = (e: Entitas, row: Baris) => JSON.stringify(Object.fromEntries(e.pk.map((c) => [c, row[c]])));

function Isian({ e, k, row, tetap, opsi }: { e: Entitas; k: KunciEntitas; row?: Baris; tetap?: Baris; opsi?: Record<string, Opsi> }) {
  return (
    <ActionForm action={simpanData} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="_e" value={k} />
      {row && <input type="hidden" name="_pk" value={pkJson(e, row)} />}
      {e.kolom.map((c) => {
        if (row && c.baru) return null;
        const nilai = row ? row[c.n] : (tetap?.[c.n] ?? c.def);
        const v = (nilai ?? "") as string | number;
        if (c.t === "hidden") return row ? null : <input key={c.n} type="hidden" name={c.n} value={v} />;
        if (c.t === "check") {
          return (
            <label key={c.n} className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name={c.n} defaultChecked={!!nilai} className="size-4 accent-zaitun-700" /> {c.l}
            </label>
          );
        }
        const o = opsi?.[c.n] ?? c.o;
        return (
          <Field key={c.n} label={c.l} required={c.req} className={cx(c.t === "textarea" && "sm:col-span-2")}>
            {c.t === "textarea" ? <Textarea name={c.n} defaultValue={v} required={c.req} />
              : c.t === "select" ? <Select name={c.n} defaultValue={v === "" ? undefined : v} required={c.req}>{o?.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</Select>
              : <Input name={c.n} type={c.t ?? "text"} step={c.t === "number" ? "any" : undefined} defaultValue={v} required={c.req} />}
          </Field>
        );
      })}
      <div className="sm:col-span-2"><Submit className="w-full">Simpan</Submit></div>
    </ActionForm>
  );
}

export function Tambah({ e: k, tetap, opsi, teks, variant = "aksen", size = "sm" }: { e: KunciEntitas; tetap?: Baris; opsi?: Record<string, Opsi>; teks?: string; variant?: BtnVar; size?: "sm" | "md" }) {
  const e: Entitas = ENTITAS[k];
  const judul = teks ?? `Tambah ${e.nama}`;
  return (
    <Modal btnSize={size} variant={variant} trigger={<><Plus className="size-3.5" /> {judul}</>} title={judul}>
      <Isian e={e} k={k} tetap={tetap} opsi={opsi} />
    </Modal>
  );
}

export function Ubah({ e: k, row, opsi }: { e: KunciEntitas; row: Baris; opsi?: Record<string, Opsi> }) {
  const e: Entitas = ENTITAS[k];
  return (
    <Modal btnSize="sm" variant="ghost" label={`Ubah ${e.nama}`} trigger={<Pencil className="size-3.5" />} title={`Ubah ${e.nama}`}>
      <Isian e={e} k={k} row={row} opsi={opsi} />
    </Modal>
  );
}

export function Hapus({ e: k, row, tanya, ke }: { e: KunciEntitas; row: Baris; tanya?: string; ke?: string }) {
  const e: Entitas = ENTITAS[k];
  return (
    <ActionForm action={hapusData} hideMessage className="inline-block">
      <input type="hidden" name="_e" value={k} />
      <input type="hidden" name="_pk" value={pkJson(e, row)} />
      {ke && <input type="hidden" name="_ke" value={ke} />}
      <Submit size="sm" variant="ghost" className="text-red-600" confirm={tanya ?? `Hapus ${e.nama} ini?`}>
        <Trash2 className="size-3.5" /><span className="sr-only">Hapus {e.nama}</span>
      </Submit>
    </ActionForm>
  );
}

export const Aksi = ({ children }: { children: React.ReactNode }) => <span className="inline-flex items-center justify-end gap-0.5">{children}</span>;

import { Trash2 } from "lucide-react";
import { ActionForm, Submit } from "@/components/form";
import { hapusModel } from "./actions";

export function HapusModel({ id, nama, sesi = 0 }: { id: number; nama: string; sesi?: number }) {
  const ikut = sesi ? ` ${sesi} sesi penilaian prioritas yang memakai model ini, termasuk peringkatnya, juga ikut terhapus.` : "";
  return (
    <ActionForm action={hapusModel} hideMessage>
      <input type="hidden" name="id_model" value={id} />
      <Submit size="sm" variant="ghost" className="text-red-600" confirm={`Hapus model "${nama}" beserta penilaian pakar dan bobotnya?${ikut} Tindakan ini tidak dapat dibatalkan.`}>
        <Trash2 className="size-3.5" /> Hapus model
      </Submit>
    </ActionForm>
  );
}

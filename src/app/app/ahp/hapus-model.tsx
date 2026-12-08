import { Trash2 } from "lucide-react";
import { ActionForm, Submit } from "@/components/form";
import { hapusModel } from "./actions";

export function HapusModel({ id, nama }: { id: number; nama: string }) {
  return (
    <ActionForm action={hapusModel} hideMessage>
      <input type="hidden" name="id_model" value={id} />
      <Submit size="sm" variant="ghost" className="text-red-600" confirm={`Hapus model "${nama}" beserta penilaian pakar dan bobotnya? Tindakan ini tidak dapat dibatalkan.`}>
        <Trash2 className="size-3.5" /> Hapus model
      </Submit>
    </ActionForm>
  );
}

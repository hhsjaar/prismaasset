import { ActionForm, Submit } from "@/components/form";
import { Badge, Select, toneStatus } from "@/components/ui";
import { label } from "@/lib/format";
import { ubahValidasi } from "./actions";

const OPSI = ["usulan", "analogi_usulan", "perlu_survei", "perlu_revisi", "disetujui", "tidak_disetujui"];

export function StatusValidasi({ tabel, id, status, admin }: { tabel: string; id: string | number; status: string; admin: boolean }) {
  if (!admin) return <Badge tone={toneStatus(status)}>{label(status)}</Badge>;
  return (
    <ActionForm action={ubahValidasi} hideMessage className="flex items-center gap-1">
      <input type="hidden" name="tabel" value={tabel} /><input type="hidden" name="id" value={id} />
      <Select name="status" defaultValue={status} className="h-8 w-auto py-0 text-xs">{OPSI.map((o) => <option key={o} value={o}>{label(o)}</option>)}</Select>
      <Submit size="sm" variant="outline">OK</Submit>
    </ActionForm>
  );
}

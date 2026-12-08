"use client";
import { useActionState, useContext, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { btn, cx, type BtnVar } from "@/components/ui";
import type { ActionState } from "@/lib/types";
import { ModalCtx } from "@/components/modal";
import { toast } from "@/components/toast";

type Act = (prev: ActionState, fd: FormData) => Promise<ActionState>;

export function ActionForm({
  action, children, className, resetOnSuccess = false, onSuccess, hideMessage,
}: { action: Act; children: ReactNode; className?: string; resetOnSuccess?: boolean; onSuccess?: () => void; hideMessage?: boolean }) {
  const [state, run] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  const tutup = useContext(ModalCtx);
  // callback disimpan di ref agar efek hanya berjalan sekali per hasil aksi
  const sesudah = useRef({ onSuccess, resetOnSuccess, tutup, hideMessage });
  sesudah.current = { onSuccess, resetOnSuccess, tutup, hideMessage };
  useEffect(() => {
    const s = sesudah.current;
    if (state?.ok) {
      if (s.resetOnSuccess) ref.current?.reset();
      s.onSuccess?.();
      if (s.tutup) {
        toast(state.message ?? "Tersimpan.");
        s.tutup();
      }
    } else if (state?.error && s.hideMessage) {
      toast(state.error, true);
    }
  }, [state]);
  return (
    <form ref={ref} action={run} className={className}>
      {children}
      {!hideMessage && <Pesan state={state} />}
    </form>
  );
}

export function Pesan({ state }: { state: ActionState }) {
  if (!state || (!state.error && !state.message)) return null;
  return (
    <p
      role="status"
      className={cx(
        "mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm",
        state.error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700",
      )}
    >
      {state.error ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
      <span>{state.error ?? state.message}</span>
    </p>
  );
}

export function Submit({ children, variant = "primary", size = "md", className, confirm, name, value }: { children: ReactNode; variant?: BtnVar; size?: "sm" | "md" | "lg"; className?: string; confirm?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={btn(variant, size, className)}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

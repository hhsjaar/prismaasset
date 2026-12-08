"use client";
import { createContext, useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { btn, cx, type BtnVar } from "@/components/ui";

/** Terisi bila komponen berada di dalam modal; ActionForm memakainya untuk menutup modal saat sukses. */
export const ModalCtx = createContext<(() => void) | null>(null);

const lebar = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

export function Modal({
  trigger, title, desc, children, size = "md", variant = "primary", btnSize = "md", className, label, defaultOpen = false,
}: {
  trigger: ReactNode;
  title: ReactNode;
  desc?: ReactNode;
  children: ReactNode;
  size?: keyof typeof lebar;
  variant?: BtnVar;
  btnSize?: "sm" | "md" | "lg";
  className?: string;
  /** nama aksesibel bila tombol hanya berisi ikon */
  label?: string;
  defaultOpen?: boolean;
}) {
  const [buka, setBuka] = useState(false);
  const tutup = useCallback(() => setBuka(false), []);
  const judul = useId();
  useEffect(() => { if (defaultOpen) setBuka(true); }, [defaultOpen]);
  const pasang = useCallback((d: HTMLDialogElement | null) => { if (d && !d.open) d.showModal(); }, []);

  return (
    <>
      <button type="button" aria-label={label} title={label} aria-haspopup="dialog" className={btn(variant, btnSize, className)} onClick={() => setBuka(true)}>
        {trigger}
      </button>
      {/* isi hanya dirender saat terbuka agar setiap kali dibuka form kembali segar */}
      {buka && createPortal(
        <dialog
          ref={pasang}
          aria-labelledby={judul}
          onClose={tutup}
          className={cx("modal m-auto w-[calc(100%-1.5rem)] overflow-hidden rounded-3xl border border-white/60 bg-white p-0 text-left text-base font-normal normal-case tracking-normal text-beton-900 shadow-2xl", lebar[size])}
        >
          <div className="flex max-h-[min(88dvh,52rem)] flex-col">
            <div className="h-1 shrink-0 bg-gradient-to-r from-zaitun-800 via-zaitun-400 to-aksen-500" />
            <header className="flex items-start justify-between gap-4 border-b border-beton-100 px-6 py-4">
              <div className="min-w-0">
                <h2 id={judul} className="text-lg font-bold tracking-tight text-zaitun-900">{title}</h2>
                {desc && <p className="mt-0.5 text-sm text-beton-500">{desc}</p>}
              </div>
              <button type="button" onClick={tutup} aria-label="Tutup" className="-mr-2 shrink-0 rounded-xl p-2 text-beton-400 transition hover:bg-beton-100 hover:text-beton-800">
                <X className="size-5" />
              </button>
            </header>
            <div className="overflow-y-auto overscroll-contain px-6 py-5">
              <ModalCtx.Provider value={tutup}>{children}</ModalCtx.Provider>
            </div>
          </div>
        </dialog>,
        document.getElementById("panel") ?? document.body,
      )}
    </>
  );
}

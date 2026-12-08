import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next")?.startsWith("/") ? searchParams.get("next")! : "/app";
  const supabase = await createClient();

  let error: string | null = null;
  if (code) {
    const r = await supabase.auth.exchangeCodeForSession(code);
    error = r.error?.message ?? null;
  } else if (token_hash && type) {
    const r = await supabase.auth.verifyOtp({ type, token_hash });
    error = r.error?.message ?? null;
  } else {
    error = "Tautan verifikasi tidak lengkap.";
  }
  if (error) return NextResponse.redirect(`${origin}/masuk?galat=${encodeURIComponent("Verifikasi gagal atau tautan kedaluwarsa.")}`);
  return NextResponse.redirect(`${origin}${next}`);
}

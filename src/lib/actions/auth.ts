"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NAMA_COOKIE_DEMO, kunciDariEmail, opsiCookieDemo } from "@/lib/demo";

export interface StatusLogin {
  error?: string;
  email?: string;
}

/** Versi demo: masuk dengan salah satu email akun demo; kata sandi tidak diperiksa. */
export async function login(_: StatusLogin, fd: FormData): Promise<StatusLogin> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const tujuan = String(fd.get("next") ?? "");
  if (!email) return { error: "Pilih salah satu akun demo di bawah.", email };

  const kunci = kunciDariEmail(email);
  if (!kunci) return { error: "Versi demo hanya menerima akun demo di bawah ini.", email };

  (await cookies()).set(NAMA_COOKIE_DEMO, kunci, opsiCookieDemo);
  // Hanya izinkan tujuan internal (cegah open redirect).
  redirect(tujuan.startsWith("/") && !tujuan.startsWith("//") ? tujuan : "/dashboard");
}

export async function logout() {
  (await cookies()).delete(NAMA_COOKIE_DEMO);
  redirect("/login");
}

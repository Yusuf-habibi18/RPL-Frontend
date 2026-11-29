import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { NAMA_COOKIE_DEMO, kunciDariCookie, penggunaDemo } from "@/lib/demo";
import type { Peran } from "@/types";

export interface KelompokTani {
  id: string;
  nama: string;
  desa: string | null;
  wilayah: string;
  createdAt: Date;
  ketuaId: string | null;
}

export interface PenggunaAktif {
  id: string;
  nama: string;
  email: string;
  peran: Peran;
  noHp: string | null;
  nik: string | null;
  alamat: string | null;
  wilayah: string | null;
  aktif: boolean;
  kelompokId: string | null;
  kelompok: KelompokTani | null;
  memimpin: KelompokTani | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Versi demo: pengguna dibaca dari cookie akun demo, datanya dari data contoh. */
export const getCurrentUser = cache(async (): Promise<PenggunaAktif | null> => {
  const kunci = kunciDariCookie((await cookies()).get(NAMA_COOKIE_DEMO)?.value);
  return kunci ? penggunaDemo(kunci) : null;
});

/** Wajib login; bila `peran` diisi, hanya role tersebut yang boleh lanjut. */
export async function requireUser(peran?: Peran[]): Promise<PenggunaAktif> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?keluar=1");
  if (peran && !peran.includes(user.peran)) redirect("/akses-ditolak");
  return user;
}

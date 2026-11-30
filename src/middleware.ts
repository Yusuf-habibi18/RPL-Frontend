import { NextResponse, type NextRequest } from "next/server";
import { bolehAkses } from "@/lib/akses";
import type { Peran } from "@/types";

/**
 * Versi demo:
 * - belum memilih akun demo → /login
 * - role tidak berhak → /akses-ditolak
 * Cookie hanya berisi kunci akun demo; data pengguna diambil dari data contoh di server.
 */
const NAMA_COOKIE_DEMO = "agri_demo";
const PERAN_AKUN: Record<string, Peran> = { ketua: "KETUA_KELOMPOK", dinas: "DINAS", admin: "ADMIN" };

/** Peran dari kunci akun demo: "petani1" … "petaniN", "ketua", "dinas", "admin". Keberadaan akun dicek ulang di server. */
function peranDariKunci(kunci: string | undefined): Peran | undefined {
  if (!kunci) return undefined;
  return /^petani\d{1,3}$/.test(kunci) ? "PETANI" : PERAN_AKUN[kunci];
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const peran = peranDariKunci(req.cookies.get(NAMA_COOKIE_DEMO)?.value);

  if (pathname === "/login") {
    if (req.nextUrl.searchParams.has("keluar")) {
      const res = NextResponse.next();
      res.cookies.delete(NAMA_COOKIE_DEMO);
      return res;
    }
    return peran ? NextResponse.redirect(new URL("/dashboard", req.url)) : NextResponse.next();
  }

  if (!peran) {
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (!bolehAkses(peran, pathname)) return NextResponse.redirect(new URL("/akses-ditolak", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico|webp)$).*)"],
};

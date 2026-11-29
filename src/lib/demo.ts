// Versi frontend saja: semua data dibaca dari data contoh (src/data-contoh/*.json), bukan database.
// Data contoh diekspor dari aplikasi lengkap untuk 4 akun demo. Perubahan dari form tidak disimpan.

import akunJson from "@/data-contoh/akun.json";
import adminJson from "@/data-contoh/admin.json";
import dinasJson from "@/data-contoh/dinas.json";
import ketuaJson from "@/data-contoh/ketua.json";
import metaJson from "@/data-contoh/meta.json";
import petaniJson from "@/data-contoh/petani.json";
import riwayatJson from "@/data-contoh/riwayat-sensor.json";
import type { PenggunaAktif } from "@/lib/current-user";
import type { dataAdmin } from "@/lib/data/admin";
import type { dataDashboardAdmin, dataDashboardDinas, dataDashboardPetani } from "@/lib/data/dashboard";
import type { ambilDataKelompok } from "@/lib/data/kelompok";
import type { RingkasanLahan } from "@/lib/data/lahan";
import type { dataLaporan } from "@/lib/data/laporan";
import type { ambilDataTanamPetani } from "@/lib/data/panen";
import type { ItemPeringatan } from "@/lib/data/peringatan";
import type { ItemRekomendasi, hitungRekomendasi } from "@/lib/data/rekomendasi";
import type { KodeRentang, RiwayatSensor } from "@/lib/data/sensor";

export type KunciAkun = "petani" | "ketua" | "dinas" | "admin";
export const KUNCI_AKUN: KunciAkun[] = ["petani", "ketua", "dinas", "admin"];

/** Cookie sesi demo: isinya hanya kunci akun demo (tidak ada data rahasia). */
export const NAMA_COOKIE_DEMO = "agri_demo";
export const opsiCookieDemo = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 8 };

/** Pesan untuk semua aksi yang di aplikasi lengkap mengubah data. */
export const PESAN_DEMO = "Mode demo: tampilan berhasil, tetapi perubahan tidak disimpan karena versi ini tanpa database.";

type Hasil<F extends (...a: never[]) => unknown> = Awaited<ReturnType<F>>;

export interface DataAkun {
  ringkasanLahan: RingkasanLahan[];
  rekomendasi: ItemRekomendasi[];
  jumlahRekomendasi: Hasil<typeof hitungRekomendasi>;
  peringatan: ItemPeringatan[];
  laporan: Hasil<typeof dataLaporan>;
  tanam?: Hasil<typeof ambilDataTanamPetani>;
  /** Per lahan; kunci "" = lahan bawaan saat dashboard dibuka tanpa memilih. */
  dashboardPetani?: Record<string, Hasil<typeof dataDashboardPetani>>;
  kelompok?: Hasil<typeof ambilDataKelompok>;
  dashboardDinas?: Hasil<typeof dataDashboardDinas>;
  dashboardAdmin?: Hasil<typeof dataDashboardAdmin>;
  admin?: Hasil<typeof dataAdmin>;
}

// ───────────────────── JSON → objek (tanggal ISO dikembalikan menjadi Date) ─────────────────────

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

function hidupkan(v: unknown): unknown {
  if (typeof v === "string") return ISO.test(v) ? new Date(v) : v;
  if (Array.isArray(v)) return v.map(hidupkan);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, hidupkan(x)]));
  return v;
}

const cache = new Map<string, unknown>();
function muat<T>(kunci: string, mentah: unknown): T {
  if (!cache.has(kunci)) cache.set(kunci, hidupkan(mentah));
  return cache.get(kunci) as T;
}

const MENTAH: Record<KunciAkun, unknown> = { petani: petaniJson, ketua: ketuaJson, dinas: dinasJson, admin: adminJson };

export const dataAkun = (k: KunciAkun) => muat<DataAkun>(`data:${k}`, MENTAH[k]);
const semuaAkun = () => muat<Record<KunciAkun, PenggunaAktif>>("akun", akunJson);
export const penggunaDemo = (k: KunciAkun) => semuaAkun()[k];

/** Kunci akun dari id pengguna (dipakai lapisan data untuk menemukan data contoh yang tepat). */
export function kunciDariUser(user: { id: string }): KunciAkun {
  const k = KUNCI_AKUN.find((x) => semuaAkun()[x].id === user.id);
  if (!k) throw new Error(`Pengguna ${user.id} tidak ada di data contoh`);
  return k;
}

export function kunciDariEmail(email: string): KunciAkun | null {
  return KUNCI_AKUN.find((k) => semuaAkun()[k].email === email.trim().toLowerCase()) ?? null;
}

export function kunciDariCookie(nilai: string | undefined): KunciAkun | null {
  return KUNCI_AKUN.includes(nilai as KunciAkun) ? (nilai as KunciAkun) : null;
}

export function riwayatSensor(lahanId: string, rentang: KodeRentang): RiwayatSensor | null {
  const semua = muat<Record<string, Record<KodeRentang, RiwayatSensor>>>("riwayat", riwayatJson);
  return semua[lahanId]?.[rentang] ?? null;
}

/** Kapan data contoh diekspor dari aplikasi lengkap. */
export const META = muat<{ dibuatPada: Date; sumber: string }>("meta", metaJson);

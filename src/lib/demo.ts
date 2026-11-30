// Versi frontend saja: semua data dibaca dari data contoh (src/data-contoh/*.ts), bukan database.
// Data contoh diekspor dari aplikasi lengkap untuk semua akun petani serta akun ketua, dinas, admin.
// Perubahan dari form tidak disimpan.

import adminData from "@/data-contoh/admin";
import akunData from "@/data-contoh/akun";
import dinasData from "@/data-contoh/dinas";
import ketuaData from "@/data-contoh/ketua";
import metaData from "@/data-contoh/meta";
import petaniData from "@/data-contoh/petani";
import riwayatData from "@/data-contoh/riwayat-sensor";
import type { PenggunaAktif } from "@/lib/current-user";
import type { DataAdmin } from "@/lib/data/admin";
import type { DashboardAdmin, DashboardDinas, DashboardPetani } from "@/lib/data/dashboard";
import type { DataKelompok } from "@/lib/data/kelompok";
import type { RingkasanLahan } from "@/lib/data/lahan";
import type { DataLaporan } from "@/lib/data/laporan";
import type { BarisTanam } from "@/lib/data/panen";
import type { ItemPeringatan } from "@/lib/data/peringatan";
import type { ItemRekomendasi } from "@/lib/data/rekomendasi";
import type { KodeRentang, RiwayatSensor } from "@/lib/data/sensor";

/** Kunci akun demo: "petani1" … "petani43", "ketua", "dinas", "admin". */
export type KunciAkun = string;

/** Cookie sesi demo: isinya hanya kunci akun demo (tidak ada data rahasia). */
export const NAMA_COOKIE_DEMO = "agri_demo";
export const opsiCookieDemo = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 8 };

/** Pesan untuk semua aksi yang di aplikasi lengkap mengubah data. */
export const PESAN_DEMO = "Mode demo: tampilan berhasil, tetapi perubahan tidak disimpan karena versi ini tanpa database.";

export interface DataAkun {
  ringkasanLahan: RingkasanLahan[];
  rekomendasi: ItemRekomendasi[];
  jumlahRekomendasi: { SIRAM: { menunggu: number; total: number }; PUPUK: { menunggu: number; total: number } };
  peringatan: ItemPeringatan[];
  laporan: DataLaporan;
  tanam?: {
    baris: BarisTanam[];
    opsiLahan: { id: string; nama: string; luasHa: number; adaTanamAktif: boolean }[];
    opsiVarietas: { id: string; nama: string; umurPanenHst: number }[];
  };
  /** Per lahan; kunci "" = lahan bawaan saat dashboard dibuka tanpa memilih. */
  dashboardPetani?: Record<string, DashboardPetani>;
  kelompok?: DataKelompok;
  dashboardDinas?: DashboardDinas;
  dashboardAdmin?: DashboardAdmin;
  admin?: DataAdmin;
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
function muat<T>(kunci: string, mentah: () => unknown): T {
  if (!cache.has(kunci)) cache.set(kunci, hidupkan(mentah()));
  return cache.get(kunci) as T;
}

const semuaAkun = () => muat<Record<KunciAkun, PenggunaAktif>>("akun", () => akunData);
const semuaPetani = () => muat<Record<KunciAkun, DataAkun>>("petani", () => petaniData);
const AKUN_LAIN: Record<string, unknown> = { ketua: ketuaData, dinas: dinasData, admin: adminData };

export function dataAkun(k: KunciAkun): DataAkun {
  if (k in AKUN_LAIN) return muat<DataAkun>(`data:${k}`, () => AKUN_LAIN[k]);
  const d = semuaPetani()[k];
  if (!d) throw new Error(`Akun ${k} tidak ada di data contoh`);
  return d;
}

export const penggunaDemo = (k: KunciAkun): PenggunaAktif | null => semuaAkun()[k] ?? null;

/** Kunci akun dari id pengguna (dipakai lapisan data untuk menemukan data contoh yang tepat). */
export function kunciDariUser(user: { id: string }): KunciAkun {
  const k = Object.keys(semuaAkun()).find((x) => semuaAkun()[x].id === user.id);
  if (!k) throw new Error(`Pengguna ${user.id} tidak ada di data contoh`);
  return k;
}

export function kunciDariEmail(email: string): KunciAkun | null {
  const e = email.trim().toLowerCase();
  return Object.keys(semuaAkun()).find((k) => semuaAkun()[k].email === e) ?? null;
}

export function kunciDariCookie(nilai: string | undefined): KunciAkun | null {
  return nilai && nilai in semuaAkun() ? nilai : null;
}

/** Semua akun petani demo untuk pilihan di halaman login (urut petani1, petani2, …). */
export function daftarPetaniDemo(): { email: string; nama: string; lahan: number }[] {
  return Object.entries(semuaAkun())
    .filter(([, u]) => u.peran === "PETANI")
    .map(([k, u]) => ({ email: u.email, nama: u.nama, lahan: semuaPetani()[k]?.ringkasanLahan.length ?? 0 }));
}

export function riwayatSensor(lahanId: string, rentang: KodeRentang): RiwayatSensor | null {
  const semua = muat<Record<string, Record<KodeRentang, RiwayatSensor>>>("riwayat", () => riwayatData);
  return semua[lahanId]?.[rentang] ?? null;
}

/** Kapan data contoh diekspor dari aplikasi lengkap. */
export const META = muat<{ dibuatPada: Date; sumber: string }>("meta", () => metaData);

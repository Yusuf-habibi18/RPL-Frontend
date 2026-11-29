import type { PenggunaAktif } from "@/lib/current-user";
import { dataAkun, kunciDariUser, type KunciAkun } from "@/lib/demo";
import type { PrediksiTampil } from "@/lib/ml/layanan-prediksi";
import { indikatorWarna, sensorOffline, type Pelanggaran } from "@/lib/rules/alert";
import type { Fase } from "@/lib/rules/estimasi-panen";
import type { Ambang, StatusKondisi, StatusSensor } from "@/types";

/**
 * Cakupan data lahan per role (NFR-06). Versi demo: cakupan = akun demo yang sedang dipakai,
 * karena data contoh sudah diekspor sesuai cakupan masing-masing akun.
 */
export interface LingkupLahan {
  kunci: KunciAkun;
}

export function lingkupLahan(user: PenggunaAktif): LingkupLahan {
  return { kunci: kunciDariUser(user) };
}

export function statusSensor(s: { status: string; terakhirAktif: Date | null }, sekarang = new Date()): StatusSensor {
  if (s.status === "NONAKTIF") return "NONAKTIF";
  return sensorOffline(s.terakhirAktif, sekarang) ? "OFFLINE" : "AKTIF";
}

export function statusKondisi(pelanggaran: Pelanggaran[]): StatusKondisi {
  const w = indikatorWarna(pelanggaran);
  return w === "MERAH" ? "KRITIS" : w === "KUNING" ? "WASPADA" : "SEHAT";
}

/** Urutan prioritas tampilan: yang paling butuh perhatian lebih dulu. */
export const URUTAN_STATUS: Record<StatusKondisi, number> = {
  KRITIS: 0,
  WASPADA: 1,
  TANPA_DATA: 2,
  SEHAT: 3,
  KOSONG: 4,
};

export interface TanamAktif {
  id: string;
  komoditas: string;
  komoditasId: string;
  varietas: string;
  tanggalTanam: Date;
  hst: number;
  fase: string;
  umurPanenHst: number;
  /** Tanggal panen yang ditampilkan: prediksi ML bila ada, selain itu estimasi aturan HST. */
  estimasiPanen: Date | null;
  /** Estimasi aturan HST (tanggal tanam + umur baku varietas, FR-18). */
  estimasiAturan: Date | null;
  /** Prediksi ML tersimpan (FR-24); null bila memakai aturan HST. */
  prediksi: PrediksiTampil | null;
  /** Alasan memakai aturan HST, atau catatan dari layanan ML. */
  keteranganPrediksi: string | null;
  luasTanamHa: number;
  fases: Fase[];
}

export interface BacaanTerakhir {
  id: string;
  kelembapanTanah: number;
  suhu: number;
  ph: number;
  waktuCatat: Date;
}

export interface RingkasanLahan {
  id: string;
  nama: string;
  luasHa: number;
  jenisTanah: string | null;
  kodeWilayah: string | null;
  pemilik: { id: string; nama: string };
  kelompok: string | null;
  desa: string | null;
  sensor: { id: string; kode: string; status: StatusSensor; terakhirAktif: Date | null; levelBaterai: number | null }[];
  bacaan: BacaanTerakhir | null;
  tanam: TanamAktif | null;
  ambang: Ambang[];
  pelanggaran: Pelanggaran[];
  status: StatusKondisi;
  adaSensorOffline: boolean;
}

/** Ringkasan lahan dalam cakupan (versi demo: dari data contoh). */
export async function ambilRingkasanLahan(lingkup: LingkupLahan): Promise<RingkasanLahan[]> {
  return dataAkun(lingkup.kunci).ringkasanLahan;
}

/** Lahan yang paling butuh perhatian lebih dulu. */
export function urutkanMenurutStatus<T extends { status: StatusKondisi }>(daftar: T[]): T[] {
  return [...daftar].sort((a, b) => URUTAN_STATUS[a.status] - URUTAN_STATUS[b.status]);
}

export function hitungStatus(daftar: { status: StatusKondisi }[]) {
  const hasil: Record<StatusKondisi, number> = { SEHAT: 0, WASPADA: 0, KRITIS: 0, TANPA_DATA: 0, KOSONG: 0 };
  for (const l of daftar) hasil[l.status]++;
  return hasil;
}

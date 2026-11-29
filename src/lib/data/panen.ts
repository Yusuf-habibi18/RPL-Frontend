import { dataAkun, kunciDariUser } from "@/lib/demo";
import { ZONA_WAKTU } from "@/lib/format";
import type { PrediksiTampil } from "@/lib/ml/layanan-prediksi";
import type { Fase } from "@/lib/rules/estimasi-panen";

export interface MusimSelesai {
  id: string;
  lahanId: string;
  lahan: string;
  desa: string | null;
  kelompok: string | null;
  varietas: string;
  tanggalTanam: Date;
  tanggalEstimasi: Date | null;
  tanggalPanen: Date;
  hasilKg: number;
  luasHa: number;
  produktivitasKgHa: number;
  /** Realisasi dikurangi estimasi (hari). Positif = panen lebih lambat dari estimasi. */
  selisihHari: number | null;
}

/** Rata-rata produktivitas tertimbang luas (kg/ha). */
export function rataProduktivitas(musim: MusimSelesai[]): number {
  const luas = musim.reduce((n, m) => n + m.luasHa, 0);
  return luas > 0 ? musim.reduce((n, m) => n + m.hasilKg, 0) / luas : 0;
}

const kunciBulan = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_WAKTU, year: "numeric", month: "2-digit" }).format(d);
const labelBulan = (d: Date) => d.toLocaleDateString("id-ID", { timeZone: ZONA_WAKTU, month: "short", year: "2-digit" });

/** Total produksi per bulan dari `dari` sampai `sampai` (bulan tanpa panen bernilai 0, maks. 24 bulan). */
export function produksiPerBulan(musim: MusimSelesai[], dari: Date, sampai: Date) {
  const hasil: { bulan: string; hasilKg: number; luasHa: number }[] = [];
  const indeks = new Map<string, number>();
  const d = new Date(dari.getFullYear(), dari.getMonth(), 15);
  while (d <= sampai && hasil.length < 24) {
    indeks.set(kunciBulan(d), hasil.length);
    hasil.push({ bulan: labelBulan(d), hasilKg: 0, luasHa: 0 });
    d.setMonth(d.getMonth() + 1);
  }
  for (const m of musim) {
    const i = indeks.get(kunciBulan(m.tanggalPanen));
    if (i === undefined) continue;
    hasil[i].hasilKg += m.hasilKg;
    hasil[i].luasHa += m.luasHa;
  }
  return hasil.map((h) => ({ ...h, hasilKg: Math.round(h.hasilKg), luasHa: Math.round(h.luasHa * 100) / 100 }));
}

// ─────────────────────────── Halaman Tanam & Panen (petani) ───────────────────────────

export interface BarisTanam {
  id: string;
  lahanId: string;
  lahan: string;
  komoditas: string;
  varietas: string;
  tanggalTanam: Date;
  tanggalTanamLabel: string;
  luasTanamHa: number;
  hst: number;
  fase: string;
  fases: Fase[];
  umurPanenHst: number;
  /** Tanggal panen yang ditampilkan: prediksi ML bila ada, selain itu aturan HST. */
  estimasiLabel: string | null;
  estimasiAturanLabel: string | null;
  sisaHari: number | null;
  /** Prediksi ML tersimpan (FR-24); null bila memakai aturan HST. */
  prediksi: PrediksiTampil | null;
  keteranganPrediksi: string | null;
  status: "AKTIF" | "SELESAI";
  realisasi: { tanggalLabel: string; hasilKg: number } | null;
  bisaCatatPanen: boolean;
  kegiatan: { id: string; jenis: string; tanggalLabel: string; keterangan: string | null; jumlah: string | null }[];
}

/** Panen boleh dicatat mulai 10 hari sebelum umur panen. */
export const HARI_SEBELUM_PANEN_BOLEH_CATAT = 10;

/** Data halaman Tanam & Panen milik petani. Versi demo: dari data contoh. */
export async function ambilDataTanamPetani(pemilikId: string): Promise<{
  baris: BarisTanam[];
  opsiLahan: { id: string; nama: string; luasHa: number; adaTanamAktif: boolean }[];
  opsiVarietas: { id: string; nama: string; umurPanenHst: number }[];
}> {
  const d = dataAkun(kunciDariUser({ id: pemilikId })).tanam;
  return d ?? { baris: [], opsiLahan: [], opsiVarietas: [] };
}

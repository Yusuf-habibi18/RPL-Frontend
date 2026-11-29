// Fitur prediksi panen (FR-24) dari data HST 0-60 satu siklus tanam.
//
// Definisi tiap fitur SAMA PERSIS dengan bangun_dataset_ml() di agri-dummy-data/generate_dummy_data.py,
// karena model dilatih dari data itu. Bila salah satu definisi berubah di sana, ubah juga di sini;
// tests/ml/fitur-panen.test.ts memeriksa kecocokannya terhadap dataset_ml_panen.csv.
//
// Fungsi di file ini murni (tanpa database) agar bisa diuji. Pengambilan data ada di
// src/lib/data/fitur-panen.ts.

import { RENTANG_FISIK } from "@/lib/validation";

/** Prediksi ML dibuat saat tanaman berumur 60 HST (sama dengan snapshot_hst data latih). */
export const SNAPSHOT_HST = 60;
/** Kelembapan tanah (%) di bawah ini = hari stres air. */
export const AMBANG_STRES_AIR = 45;
/** Suhu dasar dan batas atas perhitungan growing degree days (GDD) padi. */
export const SUHU_DASAR_GDD = 10;
export const SUHU_MAKS_GDD = 35;

const MS_WIB = 7 * 3_600_000;

export interface BacaanMentah {
  waktu: Date;
  kelembapanTanah: number;
  suhu: number;
  ph: number;
}
export interface KegiatanMentah {
  jenis: string; // SIRAM | PUPUK | ...
  tanggal: Date;
  jumlahNilai: number | null; // kg untuk PUPUK
}
export interface CuacaMentah {
  waktu: Date;
  suhu: number | null; // suhu udara rata-rata harian (°C)
  curahHujanMm: number | null;
  kelembapanUdara: number | null;
}

export interface InputFitur {
  idTanam: string;
  tanggalTanam: Date;
  musim: string;
  varietas: string;
  umurBakuHst: number;
  lokasi: string;
  jenisTanah: string;
  jenisIrigasi: string;
  luasHa: number;
  bacaan: BacaanMentah[];
  kegiatan: KegiatanMentah[];
  cuaca: CuacaMentah[];
}

/** Bentuk body POST /prediksi di agri-dummy-data/api_prediksi.py (kelas DataTanam). */
export interface PayloadPrediksi {
  id_tanam: string;
  tanggal_tanam: string; // YYYY-MM-DD
  musim: string;
  lokasi: string;
  varietas: string;
  umur_baku_hst: number;
  jenis_tanah: string;
  jenis_irigasi: string;
  luas_ha: number;
  bulan_tanam: number;
  suhu_udara_rata_c: number | null;
  curah_hujan_total_mm: number | null;
  hari_hujan: number | null;
  kelembapan_udara_rata: number | null;
  gdd_akumulasi: number | null;
  kelembapan_tanah_rata: number | null;
  hari_stres_air: number | null;
  ph_tanah_rata: number | null;
  suhu_tanah_rata_c: number | null;
  persen_data_sensor_hilang: number;
  jumlah_penyiraman: number;
  jumlah_pemupukan: number;
  hst_pupuk_pertama: number | null; // null = belum memupuk sampai 60 HST
  total_pupuk_kg_per_ha: number;
}

export interface HasilFitur {
  payload: PayloadPrediksi;
  /** true bila tanaman sudah >= SNAPSHOT_HST pada `hariIni` (prediksi ML boleh dibuat). */
  siap: boolean;
  hst: number;
  /** Alasan data belum lengkap; kosong berarti semua fitur terisi. */
  kurang: string[];
}

// ─────────────────────────────── Utilitas ───────────────────────────────

/** Tanggal kalender WIB (YYYY-MM-DD), tidak bergantung zona waktu server. */
export function tanggalWib(d: Date): string {
  return new Date(d.getTime() + MS_WIB).toISOString().slice(0, 10);
}
const bulanWib = (d: Date) => new Date(d.getTime() + MS_WIB).getUTCMonth() + 1;
const tahunWib = (d: Date) => new Date(d.getTime() + MS_WIB).getUTCFullYear();

/**
 * HST menurut tanggal kalender WIB. Sengaja tidak memakai hitungHst() (zona waktu server):
 * di server UTC (Vercel), bacaan pukul 00.00-07.00 WIB akan jatuh ke hari sebelumnya.
 * Data latih model didefinisikan dalam tanggal WIB.
 */
export function hstWib(tanggalTanam: Date, waktu: Date): number {
  return Math.round((Date.parse(tanggalWib(waktu)) - Date.parse(tanggalWib(tanggalTanam))) / 86_400_000);
}

/** Pembulatan seperti round() Python untuk tampilan; selisih di angka .5 tidak berarti bagi model. */
const bulat = (n: number, digit: number) => Math.round(n * 10 ** digit) / 10 ** digit;
const rata = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const dalam = (v: number, r: { min: number; maks: number }) => Number.isFinite(v) && v >= r.min && v <= r.maks;

/**
 * Musim tanam padi dari tanggal tanam. MT1 (rendeng/musim hujan) ditanam Agustus-Februari,
 * MT2 (gadu) ditanam Maret-Juli. Sama dengan penamaan musim di data dummy.
 */
export function tentukanMusim(tanggalTanam: Date): string {
  const bulan = bulanWib(tanggalTanam);
  const tahun = tahunWib(tanggalTanam);
  if (bulan >= 3 && bulan <= 7) return `MT2 ${tahun}`;
  const awal = bulan >= 8 ? tahun : tahun - 1;
  return `MT1 ${awal}/${awal + 1}`;
}

// ─────────────────────────────── Fitur ───────────────────────────────

/**
 * Hitung fitur HST 0..snapshotHst. Bacaan sensor dirata-ratakan per hari dulu, sehingga data
 * per 30 menit dan data harian menghasilkan fitur yang setara dengan data latih (1 nilai/hari).
 * Validasi per parameter memakai RENTANG_FISIK aplikasi, sama dengan validasi di generator.
 */
export function hitungFiturPanen(input: InputFitur, hariIni: Date = new Date(), snapshotHst = SNAPSHOT_HST): HasilFitur {
  const nHari = snapshotHst + 1;
  const hstDari = (w: Date) => hstWib(input.tanggalTanam, w);
  const dalamJendela = (h: number) => h >= 0 && h <= snapshotHst;

  // Sensor: rata-rata harian per parameter, hanya nilai dalam rentang fisik
  const perHari = new Map<number, { kel: number[]; suhu: number[]; ph: number[] }>();
  for (const b of input.bacaan) {
    const h = hstDari(b.waktu);
    if (!dalamJendela(h)) continue;
    const hari = perHari.get(h) ?? { kel: [], suhu: [], ph: [] };
    if (dalam(b.kelembapanTanah, RENTANG_FISIK.KELEMBAPAN_TANAH)) hari.kel.push(b.kelembapanTanah);
    if (dalam(b.suhu, RENTANG_FISIK.SUHU)) hari.suhu.push(b.suhu);
    if (dalam(b.ph, RENTANG_FISIK.PH)) hari.ph.push(b.ph);
    perHari.set(h, hari);
  }
  const harian = [...perHari.values()];
  const kelHarian = harian.map((h) => rata(h.kel)).filter((v): v is number => v !== null);
  const suhuHarian = harian.map((h) => rata(h.suhu)).filter((v): v is number => v !== null);
  const phHarian = harian.map((h) => rata(h.ph)).filter((v): v is number => v !== null);

  // Kegiatan sampai snapshot
  const kegiatan = input.kegiatan.map((k) => ({ ...k, hst: hstDari(k.tanggal) })).filter((k) => dalamJendela(k.hst));
  const pupuk = kegiatan.filter((k) => k.jenis === "PUPUK");

  // Cuaca: satu nilai per hari HST
  const cuacaHari = new Map<number, CuacaMentah>();
  for (const c of input.cuaca) {
    const h = hstDari(c.waktu);
    if (dalamJendela(h)) cuacaHari.set(h, c);
  }
  const cuaca = [...cuacaHari.values()];
  const nilaiCuaca = (f: (c: CuacaMentah) => number | null) =>
    cuaca.map(f).filter((v): v is number => v !== null && Number.isFinite(v));
  const suhuUdara = nilaiCuaca((c) => c.suhu);
  const hujan = nilaiCuaca((c) => c.curahHujanMm);
  const kelUdara = nilaiCuaca((c) => c.kelembapanUdara);

  const kurang: string[] = [];
  if (cuacaHari.size < nHari) kurang.push(`cuaca hanya ${cuacaHari.size} dari ${nHari} hari`);
  if (kelHarian.length === 0) kurang.push("tidak ada bacaan kelembapan tanah yang valid");
  if (phHarian.length === 0) kurang.push("tidak ada bacaan pH yang valid");
  if (suhuHarian.length === 0) kurang.push("tidak ada bacaan suhu tanah");

  const lengkapCuaca = cuacaHari.size === nHari;
  const rKel = rata(kelHarian);
  const rPh = rata(phHarian);
  const rSuhu = rata(suhuHarian);
  const rSuhuUdara = rata(suhuUdara);
  const rKelUdara = rata(kelUdara);
  const gdd = suhuUdara.reduce((s, t) => s + Math.max(0, Math.min(t, SUHU_MAKS_GDD) - SUHU_DASAR_GDD), 0);
  const totalPupuk = pupuk.reduce((s, k) => s + (k.jumlahNilai ?? 0), 0);
  const hst = hstDari(hariIni);

  return {
    hst,
    siap: hst >= snapshotHst,
    kurang,
    payload: {
      id_tanam: input.idTanam,
      tanggal_tanam: tanggalWib(input.tanggalTanam),
      musim: input.musim,
      lokasi: input.lokasi,
      varietas: input.varietas,
      umur_baku_hst: input.umurBakuHst,
      jenis_tanah: input.jenisTanah,
      jenis_irigasi: input.jenisIrigasi,
      luas_ha: input.luasHa,
      bulan_tanam: bulanWib(input.tanggalTanam),
      // Fitur cuaca hanya diisi bila 61 hari lengkap; data sebagian akan menyesatkan (mis. total hujan).
      suhu_udara_rata_c: lengkapCuaca && rSuhuUdara !== null ? bulat(rSuhuUdara, 2) : null,
      curah_hujan_total_mm: lengkapCuaca ? bulat(hujan.reduce((a, b) => a + b, 0), 1) : null,
      hari_hujan: lengkapCuaca ? hujan.filter((v) => v > 1).length : null,
      kelembapan_udara_rata: lengkapCuaca && rKelUdara !== null ? bulat(rKelUdara, 1) : null,
      gdd_akumulasi: lengkapCuaca ? bulat(gdd, 1) : null,
      kelembapan_tanah_rata: rKel === null ? null : bulat(rKel, 1),
      hari_stres_air: rKel === null ? null : kelHarian.filter((v) => v < AMBANG_STRES_AIR).length,
      ph_tanah_rata: rPh === null ? null : bulat(rPh, 2),
      suhu_tanah_rata_c: rSuhu === null ? null : bulat(rSuhu, 2),
      // Hari tanpa kelembapan valid (sensor gagal kirim atau bacaan rusak) dibagi 61 hari jendela
      persen_data_sensor_hilang: bulat((100 * (nHari - kelHarian.length)) / nHari, 1),
      jumlah_penyiraman: kegiatan.filter((k) => k.jenis === "SIRAM").length,
      jumlah_pemupukan: pupuk.length,
      hst_pupuk_pertama: pupuk.length ? Math.min(...pupuk.map((k) => k.hst)) : null,
      total_pupuk_kg_per_ha: bulat(totalPupuk / input.luasHa, 1),
    },
  };
}

// Klien layanan prediksi panen (FastAPI, agri-dummy-data/api_prediksi.py) dan konversi hasilnya
// ke kolom tabel EstimasiPanen. Fungsi di sini tidak menyentuh database agar bisa diuji.

import { z } from "zod";
import { tanggalWib, type PayloadPrediksi } from "@/lib/ml/fitur-panen";

/** Batas waktu tunggu layanan; dashboard tidak memanggil layanan, jadi ini hanya untuk tombol/skrip. */
export const BATAS_WAKTU_MS = 8_000;

const tanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const skemaRespons = z.object({
  id_tanam: z.string(),
  hst_saat_ini: z.number(),
  estimasi_aturan: z.object({ tanggal_panen: tanggal, durasi_hari: z.number() }),
  prediksi_ml: z
    .object({
      tanggal_panen: tanggal,
      rentang_tanggal_panen: z.tuple([tanggal, tanggal]),
      durasi_hari: z.number(),
      produktivitas_ton_ha: z.number(),
      hasil_kg: z.number(),
      rentang_hasil_kg: z.tuple([z.number(), z.number()]),
      versi_model: z.string(),
    })
    .nullable(),
  metode_ditampilkan: z.string(),
  keterangan: z.array(z.string()),
});
export type ResponsPrediksi = z.infer<typeof skemaRespons>;

export type HasilPanggilan =
  | { ok: true; data: ResponsPrediksi }
  | { ok: false; alasan: string; /** true bila layanan tidak bisa dihubungi sama sekali */ koneksi: boolean };

/** Panggil POST /prediksi. Tidak pernah melempar galat: kegagalan dikembalikan sebagai { ok: false }. */
export async function mintaPrediksi(
  payload: PayloadPrediksi,
  hariIni: Date,
  opsi: { url?: string; fetchFn?: typeof fetch; batasWaktuMs?: number } = {},
): Promise<HasilPanggilan> {
  const url = opsi.url ?? process.env.ML_API_URL;
  if (!url) return { ok: false, koneksi: true, alasan: "ML_API_URL belum diatur, layanan prediksi tidak dipanggil." };
  const panggil = opsi.fetchFn ?? fetch;

  let res: Response;
  try {
    res = await panggil(`${url.replace(/\/+$/, "")}/prediksi?hari_ini=${tanggalWib(hariIni)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(opsi.batasWaktuMs ?? BATAS_WAKTU_MS),
      cache: "no-store",
    });
  } catch (e) {
    const sebab = e instanceof Error && e.name === "TimeoutError" ? "batas waktu habis" : e instanceof Error ? e.message : "galat";
    return { ok: false, koneksi: true, alasan: `Layanan prediksi tidak dapat dihubungi (${sebab}).` };
  }

  if (!res.ok) {
    let detail = "";
    try {
      const j = (await res.json()) as { detail?: unknown };
      if (Array.isArray(j.detail)) {
        detail = j.detail
          .map((d: { loc?: unknown[]; msg?: string }) => `${String(d.loc?.at(-1) ?? "")}: ${d.msg ?? ""}`)
          .join("; ");
      } else if (typeof j.detail === "string") detail = j.detail;
    } catch {
      // badan respons bukan JSON
    }
    return { ok: false, koneksi: false, alasan: `Layanan prediksi menolak data (HTTP ${res.status})${detail ? `: ${detail}` : ""}.` };
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { ok: false, koneksi: false, alasan: "Respons layanan prediksi bukan JSON." };
  }
  const p = skemaRespons.safeParse(json);
  if (!p.success) return { ok: false, koneksi: false, alasan: "Format respons layanan prediksi tidak dikenali." };
  return { ok: true, data: p.data };
}

// ─────────────────────────── Konversi ke tabel EstimasiPanen ───────────────────────────

const keTanggal = (s: string) => new Date(`${s}T12:00:00+07:00`);

const KOSONG_ML = {
  tanggalEstimasiMl: null,
  tanggalMlAwal: null,
  tanggalMlAkhir: null,
  produktivitasTonHa: null,
  perkiraanKg: null,
  perkiraanKgMin: null,
  perkiraanKgMaks: null,
  versiModel: null,
};

/** Kolom EstimasiPanen bila yang ditampilkan adalah estimasi aturan HST (ML belum/tidak tersedia). */
export function dataEstimasiAturan(keterangan: string, sekarang: Date) {
  return { metode: "ATURAN", ...KOSONG_ML, keteranganMl: keterangan, diprediksiPada: sekarang };
}

/** Respons layanan → kolom EstimasiPanen. Tanggal disimpan pukul 12.00 WIB (aman untuk server UTC). */
export function keDataEstimasi(r: ResponsPrediksi, sekarang: Date) {
  const ml = r.prediksi_ml;
  const keterangan = r.keterangan.join(" ") || null;
  if (!ml) return { ...dataEstimasiAturan(keterangan ?? "Layanan prediksi memakai estimasi HST.", sekarang) };
  return {
    metode: "ML",
    tanggalEstimasiMl: keTanggal(ml.tanggal_panen),
    tanggalMlAwal: keTanggal(ml.rentang_tanggal_panen[0]),
    tanggalMlAkhir: keTanggal(ml.rentang_tanggal_panen[1]),
    produktivitasTonHa: ml.produktivitas_ton_ha,
    perkiraanKg: ml.hasil_kg,
    perkiraanKgMin: ml.rentang_hasil_kg[0],
    perkiraanKgMaks: ml.rentang_hasil_kg[1],
    versiModel: ml.versi_model,
    keteranganMl: keterangan,
    diprediksiPada: sekarang,
  };
}

// ─────────────────────────── Untuk tampilan dashboard ───────────────────────────

export interface PrediksiTampil {
  tanggal: Date;
  tanggalAwal: Date | null;
  tanggalAkhir: Date | null;
  produktivitasTonHa: number | null;
  perkiraanKg: number | null;
  kgMin: number | null;
  kgMaks: number | null;
  versiModel: string | null;
  diprediksiPada: Date | null;
}

interface BarisEstimasi {
  tanggalEstimasi: Date;
  metode: string;
  tanggalEstimasiMl: Date | null;
  tanggalMlAwal: Date | null;
  tanggalMlAkhir: Date | null;
  produktivitasTonHa: number | null;
  perkiraanKg: number | null;
  perkiraanKgMin: number | null;
  perkiraanKgMaks: number | null;
  versiModel: string | null;
  diprediksiPada: Date | null;
  keteranganMl: string | null;
}

/** Prediksi ML yang tersimpan, atau null bila yang berlaku adalah estimasi aturan HST. */
export function prediksiDariEstimasi(e: BarisEstimasi | null | undefined): PrediksiTampil | null {
  if (!e || e.metode !== "ML" || !e.tanggalEstimasiMl) return null;
  return {
    tanggal: e.tanggalEstimasiMl,
    tanggalAwal: e.tanggalMlAwal,
    tanggalAkhir: e.tanggalMlAkhir,
    produktivitasTonHa: e.produktivitasTonHa,
    perkiraanKg: e.perkiraanKg,
    kgMin: e.perkiraanKgMin,
    kgMaks: e.perkiraanKgMaks,
    versiModel: e.versiModel,
    diprediksiPada: e.diprediksiPada,
  };
}

/** Tanggal panen yang ditampilkan: prediksi ML bila ada, selain itu estimasi aturan HST. */
export function tanggalPanenTampil(e: BarisEstimasi | null | undefined): Date | null {
  return prediksiDariEstimasi(e)?.tanggal ?? e?.tanggalEstimasi ?? null;
}

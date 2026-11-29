"use server";

import { sukses, type HasilAksi } from "@/lib/actions/hasil";

/** Versi demo: tidak ada layanan ML; prediksi yang tampil adalah hasil tersimpan di data contoh. */
export async function perbaruiPrediksiAksi(_dataTanamId: string): Promise<HasilAksi> {
  return sukses("Mode demo: prediksi yang tampil adalah hasil model ML yang tersimpan di data contoh (tanpa layanan ML).");
}

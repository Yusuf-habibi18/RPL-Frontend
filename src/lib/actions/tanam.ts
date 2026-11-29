"use server";

import { sukses, type HasilAksi } from "@/lib/actions/hasil";
import { PESAN_DEMO } from "@/lib/demo";

/** Versi demo: data tanam dan panen tidak disimpan. */
export async function tambahDataTanam(_fd: FormData): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}

export async function catatRealisasiPanen(_fd: FormData): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}

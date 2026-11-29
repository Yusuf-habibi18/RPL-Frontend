"use server";

import { sukses, type HasilAksi } from "@/lib/actions/hasil";
import { PESAN_DEMO } from "@/lib/demo";

/** Versi demo: konfirmasi tidak disimpan. */
export async function konfirmasiRekomendasi(_id: string, _catatan?: string, _jumlahKg?: number): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}

export async function abaikanRekomendasi(_id: string): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}

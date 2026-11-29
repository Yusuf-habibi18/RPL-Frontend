import { dataAkun } from "@/lib/demo";
import type { LingkupLahan } from "@/lib/data/lahan";
import type { JenisRekomendasi, Prioritas, StatusRekomendasi } from "@/types";

export interface ItemRekomendasi {
  id: string;
  jenis: JenisRekomendasi;
  tindakan: string;
  alasan: string;
  dosis: string | null;
  prioritas: Prioritas;
  status: StatusRekomendasi;
  jadwalLabel: string;
  dibuatLabel: string;
  lahanId: string;
  lahan: string;
  fase: string;
  bacaan: { kelembapanTanah: number; suhu: number; ph: number; waktuLabel: string } | null;
  ambangKelembapan: { min: number; maks: number } | null;
  sumberAturan: string | null;
  kegiatanLabel: string | null;
}

/** Rekomendasi dalam cakupan (versi demo: dari data contoh, disaring di memori). */
export async function ambilRekomendasi(
  lingkup: LingkupLahan,
  filter: { jenis?: JenisRekomendasi; status?: StatusRekomendasi[]; take?: number } = {},
): Promise<ItemRekomendasi[]> {
  return dataAkun(lingkup.kunci)
    .rekomendasi.filter((r) => (!filter.jenis || r.jenis === filter.jenis) && (!filter.status || filter.status.includes(r.status)))
    .slice(0, filter.take ?? 100);
}

/** Jumlah rekomendasi per jenis & status, untuk penanda di tab. */
export async function hitungRekomendasi(lingkup: LingkupLahan): Promise<{
  SIRAM: { menunggu: number; total: number };
  PUPUK: { menunggu: number; total: number };
}> {
  return dataAkun(lingkup.kunci).jumlahRekomendasi;
}

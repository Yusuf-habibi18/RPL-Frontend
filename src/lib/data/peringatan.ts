import { dataAkun } from "@/lib/demo";
import type { LingkupLahan } from "@/lib/data/lahan";

export interface ItemPeringatan {
  id: string;
  parameter: string;
  tingkat: "WASPADA" | "BAHAYA";
  pesan: string;
  lahanId: string;
  lahan: string;
  pemilik: string;
  waktu: Date;
  waktuLabel: string;
}

/** Peringatan aktif dalam cakupan lahan pengguna (FR-14). Versi demo: dari data contoh. */
export async function ambilPeringatanAktif(lingkup: LingkupLahan, take = 20): Promise<ItemPeringatan[]> {
  return dataAkun(lingkup.kunci).peringatan.slice(0, take);
}

export async function hitungPeringatanAktif(lingkup: LingkupLahan): Promise<number> {
  return dataAkun(lingkup.kunci).peringatan.length;
}

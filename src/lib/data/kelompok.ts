import type { KelompokTani, PenggunaAktif } from "@/lib/current-user";
import { dataAkun, kunciDariUser } from "@/lib/demo";
import type { RingkasanLahan } from "@/lib/data/lahan";
import type { ItemPeringatan } from "@/lib/data/peringatan";
import type { StatusKondisi } from "@/types";

export interface AnggotaKelompok {
  id: string;
  nama: string;
  email: string;
  noHp: string | null;
  aktif: boolean;
  lahan: RingkasanLahan[];
  luasHa: number;
  statusTerburuk: StatusKondisi;
  aktivitasTerakhir: string | null;
}

export interface DataKelompok {
  kelompok: KelompokTani;
  lahan: RingkasanLahan[];
  anggota: AnggotaKelompok[];
  peringatan: ItemPeringatan[];
  jadwalPanen: {
    lahanId: string;
    lahan: string;
    pemilik: string;
    varietas: string;
    luasHa: number;
    hst: number;
    umurPanenHst: number;
    estimasi: Date;
  }[];
  kegiatan: { id: string; jenis: string; oleh: string; lahan: string; keterangan: string | null; waktuLabel: string }[];
}

/** Data kelompok tani untuk ketua (FR-20, FR-21). Versi demo: dari data contoh. */
export async function ambilDataKelompok(user: PenggunaAktif): Promise<DataKelompok | null> {
  return dataAkun(kunciDariUser(user)).kelompok ?? null;
}

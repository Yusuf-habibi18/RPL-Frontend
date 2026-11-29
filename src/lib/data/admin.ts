import { dataAkun } from "@/lib/demo";
import type { Peran, StatusSensor } from "@/types";

export interface BarisPengguna {
  id: string;
  nama: string;
  email: string;
  peran: Peran;
  noHp: string | null;
  wilayah: string | null;
  kelompokId: string | null;
  kelompok: string | null;
  aktif: boolean;
}

export interface BarisSensor {
  id: string;
  kode: string;
  lahanId: string;
  lahan: string;
  pemilik: string;
  status: StatusSensor;
  nonaktif: boolean;
  terakhirLabel: string;
  levelBaterai: number | null;
}

export interface BarisAmbang {
  id: string;
  komoditas: string;
  fase: string;
  parameter: string;
  min: number;
  maks: number;
}

export interface BarisAturan {
  id: string;
  komoditasId: string;
  komoditas: string;
  jenis: string;
  fase: string | null;
  parameter: string;
  operator: string;
  nilai: number;
  tindakan: string;
  dosis: string | null;
  sumber: string | null;
  aktif: boolean;
  dipakai: number;
}

export interface DataAdmin {
  pengguna: BarisPengguna[];
  sensor: BarisSensor[];
  ambang: BarisAmbang[];
  aturan: BarisAturan[];
  opsiKelompok: { id: string; nama: string }[];
  opsiLahan: { id: string; nama: string }[];
  opsiKomoditas: { id: string; nama: string; fase: string[] }[];
}

/** Data halaman Administrasi (FR-02, FR-06, FR-11, FR-17). Versi demo: dari data contoh akun admin. */
export async function dataAdmin(): Promise<DataAdmin> {
  const d = dataAkun("admin").admin;
  if (!d) throw new Error("Data contoh admin tidak ada");
  return d;
}

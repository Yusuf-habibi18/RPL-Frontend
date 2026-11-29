import type { RingkasanCuaca } from "@/lib/cuaca";
import type { PenggunaAktif } from "@/lib/current-user";
import { dataAkun, kunciDariUser } from "@/lib/demo";
import type { RingkasanLahan } from "@/lib/data/lahan";
import type { ItemPeringatan } from "@/lib/data/peringatan";
import type { ItemRekomendasi } from "@/lib/data/rekomendasi";
import type { RiwayatSensor } from "@/lib/data/sensor";
import type { StatusKondisi, StatusSensor } from "@/types";

export interface DashboardPetani {
  lahan: RingkasanLahan[];
  terpilih: RingkasanLahan;
  peringatan: ItemPeringatan[];
  rekomendasi: ItemRekomendasi[];
  dikerjakan: number;
  riwayat: RiwayatSensor | null;
  cuaca: RingkasanCuaca | null;
}

export interface DashboardDinas {
  jumlahPetani: number;
  lahan: RingkasanLahan[];
  status: Record<StatusKondisi, number>;
  luasTotal: number;
  luasTanamAktif: number;
  produksiSetahun: number;
  produktivitas: number;
  produksiBulanan: { hasilKg: number; luasHa: number; bulan: string }[];
  perDesa: { luasHa: number; produksiKg: number; desa: string; lahan: number; sehat: number; perhatian: number }[];
  distribusiFase: { label: string; nilai: number }[];
  distribusiVarietas: { label: string; nilai: number }[];
  prakiraan: { bulan: string; luasHa: number; perkiraanKg: number }[];
  /** Jumlah lahan yang perkiraannya memakai prediksi ML. */
  prakiraanMl: number;
  peringatan: ItemPeringatan[];
}

export interface DashboardAdmin {
  totalPengguna: number;
  penggunaAktif: number;
  penggunaPerPeran: { peran: string; jumlah: number }[];
  sensor: {
    id: string;
    kode: string;
    lahan: string;
    pemilik: string;
    status: StatusSensor;
    terakhirLabel: string;
    levelBaterai: number | null;
  }[];
  sensorAktif: number;
  sensorOffline: number;
  jumlahLahan: number;
  bacaanValid24: number;
  bacaanTidakValid24: number;
  peringatan24: number;
  notifikasiTerkirim24: number;
  notifikasiGagal24: number;
  peringatanTerbaru: { id: string; pesan: string; lahan: string; tingkat: string; status: string; waktuLabel: string }[];
}

/** Dashboard petani per lahan terpilih. Versi demo: dari data contoh. */
export async function dataDashboardPetani(user: PenggunaAktif, lahanId?: string): Promise<DashboardPetani> {
  const perLahan = dataAkun(kunciDariUser(user)).dashboardPetani;
  if (!perLahan) throw new Error("Data contoh dashboard petani tidak ada");
  return perLahan[lahanId ?? ""] ?? perLahan[""];
}

export async function dataDashboardDinas(user: PenggunaAktif): Promise<DashboardDinas> {
  const d = dataAkun(kunciDariUser(user)).dashboardDinas;
  if (!d) throw new Error("Data contoh dashboard dinas tidak ada");
  return d;
}

export async function dataDashboardAdmin(): Promise<DashboardAdmin> {
  const d = dataAkun("admin").dashboardAdmin;
  if (!d) throw new Error("Data contoh dashboard admin tidak ada");
  return d;
}

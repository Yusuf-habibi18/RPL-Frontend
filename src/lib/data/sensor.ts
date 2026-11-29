import { riwayatSensor } from "@/lib/demo";

export const RENTANG = {
  "24j": { label: "24 jam", jam: 24, emberMenit: 30 },
  "7h": { label: "7 hari", jam: 24 * 7, emberMenit: 120 },
  "30h": { label: "30 hari", jam: 24 * 30, emberMenit: 360 },
} as const;
export type KodeRentang = keyof typeof RENTANG;

export const keRentang = (v: string | undefined): KodeRentang =>
  v && v in RENTANG ? (v as KodeRentang) : "24j";

export interface TitikRiwayat {
  t: number; // epoch ms
  kelembapanTanah: number;
  suhu: number;
  ph: number;
}

export interface Statistik {
  min: number;
  rata: number;
  maks: number;
}

export interface RiwayatSensor {
  titik: TitikRiwayat[];
  jumlahBacaan: number;
  jumlahTidakValid: number;
  statistik: { kelembapanTanah: Statistik; suhu: Statistik; ph: Statistik } | null;
  terbaru: { waktuCatat: Date; kelembapanTanah: number; suhu: number; ph: number; valid: boolean; catatanValidasi: string | null }[];
}

const KOSONG: RiwayatSensor = { titik: [], jumlahBacaan: 0, jumlahTidakValid: 0, statistik: null, terbaru: [] };

/** Riwayat bacaan sensor (FR-10). Versi demo: dari data contoh per lahan & rentang. */
export async function ambilRiwayatSensor(lahanId: string, _sensorId: string | null, rentang: KodeRentang): Promise<RiwayatSensor> {
  return riwayatSensor(lahanId, rentang) ?? KOSONG;
}

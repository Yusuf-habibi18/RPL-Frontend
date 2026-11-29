import type { PenggunaAktif } from "@/lib/current-user";
import { dataAkun, kunciDariUser } from "@/lib/demo";
import { produksiPerBulan, rataProduktivitas, type MusimSelesai } from "@/lib/data/panen";

export interface FilterLaporan {
  dari: Date;
  sampai: Date;
  dariStr: string;
  sampaiStr: string;
  lahanId?: string;
  varietasId?: string;
}

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const keIso = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);

/** Baca filter dari query string; default 180 hari terakhir. */
export function bacaFilterLaporan(sp: Record<string, string | string[] | undefined>): FilterLaporan {
  const ambil = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const sampaiStr = TANGGAL.test(ambil("sampai") ?? "") ? ambil("sampai")! : keIso(new Date());
  const dariStr = TANGGAL.test(ambil("dari") ?? "")
    ? ambil("dari")!
    : keIso(new Date(Date.now() - 180 * 86_400_000));
  let dari = new Date(`${dariStr}T00:00:00+07:00`);
  let sampai = new Date(`${sampaiStr}T23:59:59+07:00`);
  if (dari > sampai) [dari, sampai] = [new Date(`${sampaiStr}T00:00:00+07:00`), new Date(`${dariStr}T23:59:59+07:00`)];
  return { dari, sampai, dariStr, sampaiStr, lahanId: ambil("lahan") || undefined, varietasId: ambil("varietas") || undefined };
}

export interface DataLaporan {
  kondisiSensor: {
    lahanId: string;
    lahan: string;
    pemilik: string;
    bacaan: number;
    validPersen: number | null;
    kelembapan: number | null;
    suhu: number | null;
    ph: number | null;
    waspada: number;
    bahaya: number;
  }[];
  musim: MusimSelesai[];
  produksiTotal: number;
  produktivitas: number;
  produksiBulanan: { hasilKg: number; luasHa: number; bulan: string }[];
  jumlahLahan: number;
  luasLahan: number;
  tanamBaru: number;
  luasTanamBaru: number;
  totalPeringatan: number;
  opsiLahan: { id: string; nama: string }[];
  opsiVarietas: { id: string; nama: string }[];
}

/**
 * Data laporan sesuai cakupan role (FR-21, FR-22). Versi demo: data contoh 180 hari terakhir saat ekspor.
 * Filter lahan, varietas, dan tanggal diterapkan ulang pada data contoh itu (panen & kondisi sensor);
 * angka tanam baru dan jumlah peringatan tetap angka periode bawaan.
 */
export async function dataLaporan(user: PenggunaAktif, f: FilterLaporan): Promise<DataLaporan> {
  const d = dataAkun(kunciDariUser(user)).laporan;
  const varietas = f.varietasId ? d.opsiVarietas.find((v) => v.id === f.varietasId)?.nama : undefined;
  const musim = d.musim.filter(
    (m) =>
      (!f.lahanId || m.lahanId === f.lahanId) &&
      (!varietas || varietas === m.varietas || varietas.endsWith(" " + m.varietas)) &&
      m.tanggalPanen >= f.dari &&
      m.tanggalPanen <= f.sampai,
  );
  const kondisiSensor = f.lahanId ? d.kondisiSensor.filter((k) => k.lahanId === f.lahanId) : d.kondisiSensor;
  return {
    ...d,
    kondisiSensor,
    musim,
    produksiTotal: musim.reduce((n, m) => n + m.hasilKg, 0),
    produktivitas: rataProduktivitas(musim),
    produksiBulanan: produksiPerBulan(musim, f.dari, f.sampai),
    jumlahLahan: f.lahanId ? kondisiSensor.length : d.jumlahLahan,
  };
}

import type { DraftRekomendasi, Parameter, Prioritas, TingkatPeringatan } from "@/types";
import type { Pelanggaran } from "@/lib/rules/alert";

/**
 * Jeda (histeresis) peringatan dini. Peringatan dibuka bila bacaan di luar batas MIN_BERTURUT_BUKA kali
 * berturut-turut, dan ditutup bila normal MIN_BERTURUT_TUTUP kali berturut-turut. Tanpa jeda, nilai yang
 * naik-turun tipis di sekitar batas membuka-menutup peringatan berulang kali dan membanjiri petani dengan
 * notifikasi. Dipakai juga oleh prisma/seed.ts agar data seed dan data live berperilaku sama.
 */
export const MIN_BERTURUT_BUKA = 2;
export const MIN_BERTURUT_TUTUP = 4;

/** Jumlah bacaan valid terakhir yang perlu dibaca untuk memutuskan buka/tutup. */
export const JENDELA_BACAAN = Math.max(MIN_BERTURUT_BUKA, MIN_BERTURUT_TUTUP);

export type KeputusanPeringatan =
  | { aksi: "BUKA"; pelanggaran: Pelanggaran }
  | { aksi: "NAIKKAN"; pelanggaran: Pelanggaran }
  | { aksi: "TUTUP" }
  | { aksi: "TETAP" };

/**
 * Putuskan nasib peringatan satu parameter berdasarkan bacaan valid terakhir.
 * @param riwayat pelanggaran per bacaan, urut dari lama ke baru (bacaan terbaru di akhir)
 * @param terbuka tingkat peringatan yang masih terbuka untuk parameter ini, atau null
 */
export function putuskanPeringatan(
  parameter: Parameter,
  riwayat: Pelanggaran[][],
  terbuka: TingkatPeringatan | null,
): KeputusanPeringatan {
  const terakhir = riwayat.at(-1)?.find((p) => p.parameter === parameter);
  const langgar = (r: Pelanggaran[]) => r.some((p) => p.parameter === parameter);

  let berturut = 0;
  for (let i = riwayat.length - 1; i >= 0 && langgar(riwayat[i]) === Boolean(terakhir); i--) berturut++;

  if (terakhir) {
    if (!terbuka) return berturut >= MIN_BERTURUT_BUKA ? { aksi: "BUKA", pelanggaran: terakhir } : { aksi: "TETAP" };
    // Eskalasi: nilai makin jauh dari batas.
    if (terbuka === "WASPADA" && terakhir.tingkat === "BAHAYA") return { aksi: "NAIKKAN", pelanggaran: terakhir };
    return { aksi: "TETAP" };
  }
  return terbuka && berturut >= MIN_BERTURUT_TUTUP ? { aksi: "TUTUP" } : { aksi: "TETAP" };
}

/** Rekomendasi berstatus MENUNGGU yang sudah tersimpan. */
export interface RekomendasiMenunggu {
  id: string;
  jenis: DraftRekomendasi["jenis"];
  aturanId: string | null;
  tindakan: string;
  prioritas: Prioritas;
  /** Bila diisi, alasan yang berubah (mis. angka kelembapan terbaru) juga memicu pembaruan. */
  alasan?: string;
}

export interface RencanaRekomendasi {
  buat: DraftRekomendasi[];
  perbarui: { id: string; draf: DraftRekomendasi }[];
  kedaluwarsa: string[];
}

/** Rekomendasi dianggap "sama" bila jenisnya sama dan (untuk pupuk) berasal dari aturan yang sama. */
export const kunciRekomendasi = (r: { jenis: string; aturanId?: string | null }) => `${r.jenis}:${r.aturanId ?? ""}`;

/**
 * Tentukan rekomendasi yang dibuat, diperbarui, atau kedaluwarsa setelah bacaan baru masuk.
 * - Draf dari bacaan terbaru yang belum punya rekomendasi MENUNGGU → dibuat, kecuali baru saja dikerjakan /
 *   diabaikan petani (`jeda`), agar rekomendasi yang sama tidak muncul lagi tiap 10 menit.
 * - Sudah ada yang MENUNGGU → tidak digandakan; diperbarui bila tindakan/prioritas/alasannya berubah
 *   (mis. kering biasa menjadi kritis, atau angka kelembapan di alasan bergeser).
 * - Rekomendasi MENUNGGU yang kondisinya sudah tidak terpenuhi pada MIN_BERTURUT_TUTUP bacaan terakhir → KEDALUWARSA.
 * @param drafPerBacaan draf hasil mesin aturan per bacaan valid, urut dari lama ke baru
 * @param jeda kunci rekomendasi (kunciRekomendasi) yang baru saja ditangani petani
 */
export function rencanakanRekomendasi(
  drafPerBacaan: DraftRekomendasi[][],
  menunggu: RekomendasiMenunggu[],
  jeda: ReadonlySet<string> = new Set(),
): RencanaRekomendasi {
  const rencana: RencanaRekomendasi = { buat: [], perbarui: [], kedaluwarsa: [] };
  const terbaru = drafPerBacaan.at(-1) ?? [];
  const menurutKunci = new Map(menunggu.map((m) => [kunciRekomendasi(m), m]));

  for (const d of terbaru) {
    const ada = menurutKunci.get(kunciRekomendasi(d));
    if (ada) {
      const berubah = ada.tindakan !== d.tindakan || ada.prioritas !== d.prioritas || (ada.alasan !== undefined && ada.alasan !== d.alasan);
      if (berubah) rencana.perbarui.push({ id: ada.id, draf: d });
    } else if (!jeda.has(kunciRekomendasi(d))) {
      rencana.buat.push(d);
    }
  }

  if (drafPerBacaan.length >= MIN_BERTURUT_TUTUP) {
    const masihBerlaku = new Set(drafPerBacaan.slice(-MIN_BERTURUT_TUTUP).flat().map(kunciRekomendasi));
    for (const m of menunggu) if (!masihBerlaku.has(kunciRekomendasi(m))) rencana.kedaluwarsa.push(m.id);
  }
  return rencana;
}

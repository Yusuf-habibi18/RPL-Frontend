import { Leaf, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { ItemRekomendasi } from "@/lib/data/rekomendasi";

const URUTAN_PRIORITAS = { TINGGI: 0, SEDANG: 1, RENDAH: 2 } as const;

/** Saran yang paling perlu dikerjakan lebih dulu: prioritas tertinggi, penyiraman sebelum pemupukan. */
export function saranTeratas(saran: ItemRekomendasi[]): ItemRekomendasi | undefined {
  return [...saran].sort(
    (a, b) => URUTAN_PRIORITAS[a.prioritas] - URUTAN_PRIORITAS[b.prioritas] || (a.jenis === b.jenis ? 0 : a.jenis === "SIRAM" ? -1 : 1),
  )[0];
}

/** Bukit rumput dekoratif di dasar panel. */
function BukitRumput() {
  const helai = Array.from({ length: 46 }, (_, i) => {
    const x = 4 + i * 8.6;
    const lengkung = 46 - Math.sin((i / 45) * Math.PI) * 30;
    const h = 9 + ((i * 7) % 5) * 2.4;
    const miring = ((i * 13) % 7) - 3;
    return `M${x.toFixed(1)} ${lengkung.toFixed(1)} q${(miring / 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${miring} ${-h}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 400 110" className="pointer-events-none mt-auto block h-auto w-full" aria-hidden>
      <defs>
        <linearGradient id="rs-bukit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7CC35A" />
          <stop offset="1" stopColor="#3F8F3A" />
        </linearGradient>
        <linearGradient id="rs-bukit-2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A9D86E" />
          <stop offset="1" stopColor="#5EA846" />
        </linearGradient>
      </defs>
      <path d="M0 70 Q90 30 200 52 T400 44 V110 H0 Z" fill="url(#rs-bukit-2)" opacity="0.7" />
      <path d="M0 46 Q200 0 400 46 V110 H0 Z" fill="url(#rs-bukit)" />
      <path d={helai} stroke="#4E9E3F" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      {[60, 128, 214, 300, 352].map((x, i) => (
        <circle key={x} cx={x} cy={44 - Math.sin((x / 400) * Math.PI) * 26 + 10} r={i % 2 ? 2.2 : 2.8} fill={i % 2 ? "#FDE68A" : "#FFFFFF"} />
      ))}
    </svg>
  );
}

/**
 * Ringkasan saran bergaya percakapan: pertanyaan petani dan jawaban yang disusun otomatis dari
 * saran mesin aturan (bukan model bahasa), dengan jumlah saran dan tindakan pertama yang dianjurkan.
 */
export function RingkasanSaran({
  namaPetani,
  saran,
  lahanPerluPerhatian,
  totalLahan,
}: {
  namaPetani: string;
  /** Saran berstatus MENUNGGU di semua lahan. */
  saran: ItemRekomendasi[];
  lahanPerluPerhatian: number;
  totalLahan: number;
}) {
  const atas = saranTeratas(saran);
  const tinggi = saran.filter((s) => s.prioritas === "TINGGI").length;
  const namaDepan = namaPetani.split(" ")[0];

  return (
    <Card className="flex flex-col overflow-hidden" style={{ ["--d" as string]: "120ms" }}>
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#16834A,#20B66A)] px-3 py-1.5 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgb(22_131_74/0.9)]">
          <Sparkles className="size-4" aria-hidden /> Ringkasan saran
        </span>
        <span className="text-xs text-muted">Dari data sensor terbaru</span>
      </div>

      <div className="space-y-3 px-5 pt-4">
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-md bg-lime/30 px-4 py-3 text-sm leading-relaxed text-fg">
          Apa yang perlu saya kerjakan di sawah hari ini?
        </p>

        <div className="flex items-start gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar text-lime" aria-hidden>
            <Leaf className="size-[18px]" />
          </span>
          <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md border border-line bg-soft/60 p-4">
            <p className="font-semibold">Saran untuk {namaDepan} hari ini</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-card px-3 py-2 text-center ring-1 ring-line">
                <p className="text-[11px] text-muted">Perlu dikerjakan</p>
                <p className="text-lg font-bold num">{saran.length}</p>
              </div>
              <div className="rounded-xl bg-card px-3 py-2 text-center ring-1 ring-line">
                <p className="text-[11px] text-muted">Prioritas tinggi</p>
                <p className={`text-lg font-bold num ${tinggi ? "text-danger" : ""}`}>{tinggi}</p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-fg/90">
              {atas ? (
                <>
                  Mulai dari <b>{atas.tindakan.toLowerCase()}</b> di <b>{atas.lahan}</b> ({atas.jadwalLabel.toLowerCase()}). {atas.alasan}
                  {saran.length > 1 && ` Masih ada ${saran.length - 1} saran lain di daftar bawah.`}
                </>
              ) : (
                "Semua lahan dalam batas aman. Tidak ada penyiraman atau pemupukan yang perlu dikerjakan sekarang."
              )}
            </p>
            <p className="mt-2 text-xs text-muted">
              {lahanPerluPerhatian} dari {totalLahan} lahan perlu perhatian. Disusun otomatis dari mesin aturan dan pedoman penyuluh.
            </p>
          </div>
        </div>
      </div>

      <BukitRumput />
    </Card>
  );
}

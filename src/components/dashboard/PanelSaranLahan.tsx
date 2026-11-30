import Link from "next/link";
import { Droplets, FlaskConical, Sprout, Thermometer } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { WARNA_STATUS } from "@/components/ui/status";
import { IlustrasiSawah, type DataPemupukan, type JenisPupuk, type KondisiAir } from "@/components/viz/IlustrasiSawah";
import { cn } from "@/lib/cn";
import type { ItemRekomendasi } from "@/lib/data/rekomendasi";
import type { RingkasanLahan } from "@/lib/data/lahan";
import { formatAngka, judulKata, waktuRelatif } from "@/lib/format";
import type { Parameter, StatusKondisi } from "@/types";

const LABEL_STATUS: Record<StatusKondisi, string> = {
  SEHAT: "Sehat",
  WASPADA: "Perlu perhatian",
  KRITIS: "Kritis",
  TANPA_DATA: "Tanpa data",
  KOSONG: "Belum ditanami",
};

/** Data versi pemupukan: posisi pH terhadap batas aman dan jenis pupuk dari saran yang menunggu. */
export function dataPemupukan(l: RingkasanLahan, saranPupuk: ItemRekomendasi[]): DataPemupukan {
  const ph = l.pelanggaran.find((p) => p.parameter === "PH");
  const statusPh = !l.bacaan ? null : ph ? (ph.arah === "RENDAH" ? "ASAM" : "BASA") : "NORMAL";
  // Kapur didahulukan: pH harus dibenahi sebelum pupuk lain efektif.
  const cocok = (pola: RegExp) => saranPupuk.some((s) => pola.test(s.tindakan));
  const jenisPupuk: JenisPupuk | null =
    saranPupuk.length === 0 ? null : cocok(/kapur|dolomit/i) ? "KAPUR" : cocok(/\bKCl\b/i) ? "KCL" : cocok(/\bZA\b/) ? "ZA" : "PUPUK";
  return { statusPh, jenisPupuk };
}

const LABEL_PH = { ASAM: "terlalu asam", BASA: "terlalu basa", NORMAL: "normal" } as const;

/** Kondisi air untuk ilustrasi: kering bila kelembapan di bawah batas atau ada saran siram yang menunggu. */
export function kondisiAir(l: RingkasanLahan, adaSaranSiram: boolean): KondisiAir {
  if (!l.bacaan) return "TANPA_DATA";
  const kering = l.pelanggaran.some((p) => p.parameter === "KELEMBAPAN_TANAH" && p.arah === "RENDAH");
  return kering || adaSaranSiram ? "KERING" : "CUKUP";
}

/** Label kaca yang melayang di atas ilustrasi; bisa diklik menuju tab terkait. */
function Chip({ href, warna, children, className }: { href: string; warna: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "glass lift absolute inline-flex items-center whitespace-nowrap rounded-full font-semibold text-fg [&_svg]:size-[1.15em]",
        "gap-[clamp(4px,1cqw,8px)] px-[clamp(6px,1.6cqw,12px)] py-[clamp(2px,0.8cqw,6px)] text-[clamp(9px,1.85cqw,14px)]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className,
      )}
    >
      <span className="size-[0.55em] shrink-0 rounded-full" style={{ backgroundColor: warna }} aria-hidden />
      {children}
    </Link>
  );
}

function Metrik({
  ikon,
  label,
  labelPendek,
  nilai,
  satuan,
  ambang,
  langgar,
}: {
  ikon: ReactNode;
  label: string;
  /** Label untuk layar sempit (HP) bila label lengkap tidak muat. */
  labelPendek?: string;
  nilai: number | null;
  satuan: string;
  ambang?: { min: number; maks: number };
  langgar: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-bg/50 px-2 py-2 sm:px-3 sm:py-2.5">
      <p className="flex min-w-0 items-center gap-1 truncate text-[11px] text-muted sm:gap-1.5 sm:text-xs [&>svg]:size-3.5 [&>svg]:shrink-0">
        {ikon}
        {labelPendek ? (
          <>
            <span className="sm:hidden">{labelPendek}</span>
            <span className="hidden sm:inline">{label}</span>
          </>
        ) : (
          label
        )}
      </p>
      <p className={cn("mt-0.5 text-lg font-bold num", langgar && "text-danger")}>
        {nilai === null ? "–" : formatAngka(nilai, satuan === "" ? 2 : 1)}
        <span className="ml-0.5 text-sm font-medium text-muted">{satuan}</span>
      </p>
      {ambang && (
        <p className="text-[11px] text-muted">
          Aman {formatAngka(ambang.min, satuan === "" ? 1 : 0)}–{formatAngka(ambang.maks, satuan === "" ? 1 : 0)}
          {satuan}
        </p>
      )}
    </div>
  );
}

/**
 * Panel utama halaman Saran: ilustrasi petak sawah yang digambar sesuai kondisi lahan terpilih,
 * label melayang (penyiraman, pertumbuhan, kesehatan tanah), angka sensor terakhir, dan pilihan lahan.
 */
export function PanelSaranLahan({
  lahan,
  daftarLahan,
  saran,
  mode,
  hrefLahan,
  hrefJenis,
}: {
  lahan: RingkasanLahan;
  daftarLahan: RingkasanLahan[];
  /** Saran berstatus MENUNGGU di semua lahan. */
  saran: ItemRekomendasi[];
  /** Tab yang sedang dibuka: menentukan versi ilustrasi (penyiraman atau pemupukan). */
  mode: "SIRAM" | "PUPUK";
  hrefLahan: (id: string) => string;
  hrefJenis: (jenis: "SIRAM" | "PUPUK") => string;
}) {
  const siram = saran.filter((s) => s.lahanId === lahan.id && s.jenis === "SIRAM");
  const pupuk = saran.filter((s) => s.lahanId === lahan.id && s.jenis === "PUPUK");
  const kondisi = kondisiAir(lahan, siram.length > 0);
  const dp = mode === "PUPUK" ? dataPemupukan(lahan, pupuk) : undefined;
  const t = lahan.tanam;
  const b = lahan.bacaan;
  const ambang = (p: Parameter) => lahan.ambang.find((a) => a.parameter === p);
  const langgar = (p: Parameter) => lahan.pelanggaran.some((x) => x.parameter === p);

  return (
    <Card className="relative overflow-hidden p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Lahan dipantau</p>
          <h2 className="mt-0.5 text-xl font-bold tracking-tight sm:text-2xl">{lahan.nama}</h2>
          <p className="mt-0.5 text-sm text-muted">
            {t ? `${t.varietas} · fase ${judulKata(t.fase).toLowerCase()} · HST ${t.hst} dari ${t.umurPanenHst}` : "Belum ada tanaman aktif"}
            {b && ` · data ${waktuRelatif(b.waktuCatat)}`}
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-sm font-semibold">
          <span className="size-2 rounded-full" style={{ backgroundColor: WARNA_STATUS[lahan.status] }} aria-hidden />
          {LABEL_STATUS[lahan.status]}
        </span>
      </div>

      <div className="@container relative -mx-2 mt-2">
        <IlustrasiSawah kondisi={kondisi} fase={t?.fase ?? null} pemupukan={dp} className="h-auto w-full" />
        {dp ? (
          <Chip href={hrefJenis("PUPUK")} warna={pupuk.length ? "#D97706" : "#16A34A"} className="left-[3%] top-[66%] anim-bob">
            <FlaskConical className="size-4 text-warning" aria-hidden />
            {pupuk.length ? `Pemupukan · ${pupuk.length} saran` : "Tidak perlu pupuk"}
          </Chip>
        ) : (
          <Chip href={hrefJenis("SIRAM")} warna={siram.length ? "#2563EB" : "#16A34A"} className="left-[3%] top-[66%] anim-bob">
            <Droplets className="size-4 text-data" aria-hidden />
            {siram.length ? `Penyiraman · ${siram.length} saran` : kondisi === "TANPA_DATA" ? "Air: tanpa data" : "Air cukup"}
          </Chip>
        )}
        {t && (
          <Chip href={hrefJenis("SIRAM")} warna="#A3E635" className="left-[4%] top-[6%] anim-bob [--d:700ms]">
            <Sprout className="size-4 text-primary" aria-hidden />
            Fase {judulKata(t.fase).toLowerCase()} · {Math.min(100, Math.round((t.hst / t.umurPanenHst) * 100))}%
          </Chip>
        )}
        {dp ? (
          <Chip
            href={hrefJenis("PUPUK")}
            warna={dp.statusPh === "NORMAL" ? "#16A34A" : dp.statusPh ? "#DC2626" : "#9AA8A0"}
            className="right-[3%] top-[26%] anim-bob [--d:1400ms]"
          >
            <FlaskConical className="size-4 text-primary" aria-hidden />
            {b && dp.statusPh ? `pH ${formatAngka(b.ph, 2)} · ${LABEL_PH[dp.statusPh]}` : "pH: tanpa data"}
          </Chip>
        ) : (
          <Chip
            href={hrefJenis("PUPUK")}
            warna={pupuk.length ? "#D97706" : "#16A34A"}
            // Gembor selalu menyusuri bagian atas di tab ini: label di muka tanah agar tidak tertimpa.
            className="right-[3%] top-[66%] anim-bob [--d:1400ms]"
          >
            <FlaskConical className="size-4 text-primary" aria-hidden />
            {pupuk.length ? `Pemupukan · ${pupuk.length} saran` : b ? `pH ${formatAngka(b.ph, 2)} · tanah sehat` : "Tanah: tanpa data"}
          </Chip>
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
        <Metrik
          ikon={<Droplets />}
          label="Kelembapan"
          labelPendek="Lembap"
          nilai={b?.kelembapanTanah ?? null}
          satuan="%"
          ambang={ambang("KELEMBAPAN_TANAH")}
          langgar={langgar("KELEMBAPAN_TANAH")}
        />
        <Metrik ikon={<FlaskConical />} label="pH tanah" nilai={b?.ph ?? null} satuan="" ambang={ambang("PH")} langgar={langgar("PH")} />
        <Metrik ikon={<Thermometer />} label="Suhu" nilai={b?.suhu ?? null} satuan="°C" ambang={ambang("SUHU")} langgar={langgar("SUHU")} />
      </div>

      {daftarLahan.length > 1 && (
        <nav aria-label="Pilih lahan" className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap">
          {daftarLahan.map((l) => {
            const aktif = l.id === lahan.id;
            const n = saran.filter((s) => s.lahanId === l.id).length;
            return (
              <Link
                key={l.id}
                href={hrefLahan(l.id)}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                  aktif ? "border-sidebar bg-sidebar text-white" : "border-line bg-card text-fg hover:border-primary/40",
                )}
              >
                <span className="size-2 rounded-full" style={{ backgroundColor: WARNA_STATUS[l.status] }} aria-hidden />
                {l.nama}
                {n > 0 && (
                  <span className={cn("rounded-full px-1.5 text-xs font-bold", aktif ? "bg-white/20" : "bg-soft text-primary")}>{n}</span>
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </Card>
  );
}

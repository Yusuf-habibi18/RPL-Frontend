import { Sprout } from "lucide-react";
import type { CSSProperties } from "react";
import { STATUS_KONDISI, STATUS_SENSOR } from "@/components/ui/status";
import { AngkaBerjalan } from "@/components/viz/AngkaBerjalan";
import type { RingkasanLahan } from "@/lib/data/lahan";
import { cn } from "@/lib/cn";
import { waktuRelatif } from "@/lib/format";
import type { Parameter } from "@/types";

const SKALA: Record<Parameter, { label: string; satuan: string; min: number; maks: number; desimal: number }> = {
  KELEMBAPAN_TANAH: { label: "Kelembapan", satuan: "%", min: 0, maks: 100, desimal: 1 },
  PH: { label: "pH tanah", satuan: "", min: 3, maks: 10, desimal: 2 },
  SUHU: { label: "Suhu tanah", satuan: "°C", min: 15, maks: 40, desimal: 1 },
};
const persen = (v: number, p: Parameter) => Math.max(0, Math.min(100, ((v - SKALA[p].min) / (SKALA[p].maks - SKALA[p].min)) * 100));

/**
 * Kartu "kesehatan tanah" berlatar hijau pekat: tiap parameter berupa pita dengan zona batas aman
 * (pita terang), batang nilai yang tumbuh, dan keterangan Aman / Rendah / Tinggi.
 */
export function KartuTanah({ lahan, className }: { lahan: RingkasanLahan; className?: string }) {
  const b = lahan.bacaan;
  const info = STATUS_KONDISI[lahan.status];
  const sensor = lahan.sensor[0];
  const nilai: Record<Parameter, number | null> = {
    KELEMBAPAN_TANAH: b?.kelembapanTanah ?? null,
    PH: b?.ph ?? null,
    SUHU: b?.suhu ?? null,
  };

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-3xl bg-[linear-gradient(150deg,#3FA866_0%,#16834A_38%,#123B28_100%)] p-5 text-white shadow-[0_22px_40px_-24px_rgb(18_59_40/0.8)]",
        className,
      )}
      aria-labelledby="judul-tanah"
    >
      <div className="hud-grid pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.06)_1px,transparent_1px)]" />
      <div className="anim-glow pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-lime/25 blur-3xl" />
      {/* jalur sirkuit dekoratif */}
      <svg className="pointer-events-none absolute bottom-0 right-0 h-24 w-40 opacity-40" viewBox="0 0 160 96" fill="none" aria-hidden>
        <path d="M160 70H112l-14-14H60M160 86h-28l-10-10H84" stroke="#A3E635" strokeWidth="1.2" />
        <path d="M160 70H112l-14-14H60" stroke="#ECFCCB" strokeWidth="3" pathLength={100} className="anim-paket" style={{ "--durasi": "3.5s" } as CSSProperties} />
        <circle cx="60" cy="56" r="3" fill="#A3E635" />
        <circle cx="84" cy="76" r="3" fill="#A3E635" />
      </svg>

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25">
            <Sprout className="size-[18px] text-lime" aria-hidden />
          </span>
          <div>
            <h2 id="judul-tanah" className="font-semibold leading-tight">
              Kesehatan tanah
            </h2>
            <p className="text-xs text-white/65">Sensor di {lahan.nama}</p>
          </div>
        </div>
        <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold ring-1 ring-white/25">{info.label}</span>
      </div>

      <ul className="relative mt-5 space-y-4">
        {(Object.keys(SKALA) as Parameter[]).map((p, k) => {
          const v = nilai[p];
          const a = lahan.ambang.find((x) => x.parameter === p);
          const langgar = lahan.pelanggaran.find((x) => x.parameter === p);
          const ket = v === null ? "Tidak ada data" : !langgar ? "Aman" : langgar.arah === "RENDAH" ? "Terlalu rendah" : "Terlalu tinggi";
          return (
            <li key={p}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-white/80">{SKALA[p].label}</span>
                <span className="font-bold">
                  {v === null ? "–" : <AngkaBerjalan nilai={v} desimal={SKALA[p].desimal} />}
                  <span className="ml-0.5 text-xs font-medium text-white/70">{SKALA[p].satuan}</span>
                </span>
              </div>
              <div className="relative mt-1.5 h-2.5 rounded-full bg-white/12">
                {a && (
                  <span
                    className="absolute inset-y-0 rounded-full bg-lime/30 ring-1 ring-lime/40"
                    style={{ left: `${persen(a.min, p)}%`, width: `${persen(a.maks, p) - persen(a.min, p)}%` }}
                    title={`Batas aman ${a.min}–${a.maks}${SKALA[p].satuan}`}
                  />
                )}
                {v !== null && (
                  <>
                    <span
                      className="anim-grow-x absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,rgb(255_255_255/0.25),rgb(255_255_255/0.85))]"
                      style={{ width: `${persen(v, p)}%`, "--d": `${200 + k * 150}ms` } as CSSProperties}
                    />
                    <span
                      className={cn(
                        "absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white",
                        langgar ? (langgar.tingkat === "BAHAYA" ? "bg-danger" : "bg-warning") : "bg-lime",
                      )}
                      style={{ left: `${persen(v, p)}%` }}
                      aria-hidden
                    />
                  </>
                )}
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-white/60">
                <span>{a ? `Aman ${a.min}–${a.maks}${SKALA[p].satuan}` : "Batas belum diatur"}</span>
                <span className={cn("font-semibold", langgar ? "text-[#FDE68A]" : "text-lime")}>{ket}</span>
              </div>
            </li>
          );
        })}
      </ul>

      {sensor && (
        <p className="relative mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/15 pt-3 text-xs text-white/70">
          <span className="font-mono text-[11px] text-white/85">{sensor.kode}</span>
          <span>· {STATUS_SENSOR[sensor.status].label}</span>
          {sensor.levelBaterai !== null && <span>· baterai {sensor.levelBaterai}%</span>}
          {b && <span>· {waktuRelatif(b.waktuCatat)}</span>}
        </p>
      )}
    </section>
  );
}

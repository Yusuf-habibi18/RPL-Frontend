import { CloudRain, CloudSun, Droplet, Sun } from "lucide-react";
import type { CSSProperties } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { AngkaBerjalan } from "@/components/viz/AngkaBerjalan";
import type { RingkasanCuaca } from "@/lib/cuaca";
import { formatJam } from "@/lib/format";
import { cn } from "@/lib/cn";

const SUHU_MIN = 20;
const SUHU_MAKS = 36;
const posisi = (t: number) => Math.max(0, Math.min(100, ((t - SUHU_MIN) / (SUHU_MAKS - SUHU_MIN)) * 100));

/** Ringkasan cuaca (FR-09) dengan pita gradasi suhu; sumber dummy ditandai jelas. */
export function WeatherCard({ cuaca, className }: { cuaca: RingkasanCuaca | null; className?: string }) {
  const hujan = (cuaca?.curahHujanMm24j ?? 0) >= 10;
  const Ikon = hujan ? CloudRain : (cuaca?.suhu ?? 0) >= 31 ? Sun : CloudSun;

  return (
    <Card className={cn("relative h-full overflow-hidden p-5", className)}>
      <div className="anim-glow pointer-events-none absolute -right-10 -top-12 size-40 rounded-full bg-[#FCD34D]/25 blur-3xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Cuaca</h2>
          <p className="text-xs text-muted">{cuaca ? `Diperbarui ${formatJam(cuaca.waktu)}` : "Tidak tersedia"}</p>
        </div>
        {cuaca?.sumber === "DUMMY" ? <Badge tone="neutral">Data contoh</Badge> : cuaca ? <Badge tone="info">BMKG</Badge> : null}
      </div>

      {!cuaca ? (
        <p className="relative mt-4 text-sm text-muted">Data cuaca belum dapat diambil. Rekomendasi tetap berjalan tanpa prakiraan hujan.</p>
      ) : (
        <>
          <div className="relative mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Ikon className="anim-drift size-12 text-[#F59E0B] drop-shadow-[0_0_14px_rgb(245_158_11/0.4)]" aria-hidden />
              <div>
                <p className="text-4xl font-bold tracking-tight">
                  {cuaca.suhu === null ? "–" : <AngkaBerjalan nilai={cuaca.suhu} />}
                  <span className="align-top text-xl">°</span>
                </p>
                <p className="text-xs text-muted">{cuaca.deskripsi}</p>
              </div>
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex items-center justify-end gap-1.5">
                <dt className="sr-only">Kelembapan udara</dt>
                <Droplet className="size-3.5 text-data" aria-hidden />
                <dd className="font-semibold num">{cuaca.kelembapanUdara != null ? `${cuaca.kelembapanUdara}%` : "–"}</dd>
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <dt className="sr-only">Hujan 24 jam</dt>
                <CloudRain className="size-3.5 text-data" aria-hidden />
                <dd className="font-semibold num">{cuaca.curahHujanMm24j} mm</dd>
              </div>
            </dl>
          </div>

          {/* Pita gradasi suhu udara */}
          {cuaca.suhu !== null && (
            <div className="relative mt-5">
              <div className="relative h-3 rounded-full bg-[linear-gradient(90deg,#16A34A,#84CC16_30%,#FACC15_55%,#F97316_78%,#DC2626)]">
                <div className="absolute inset-0 rounded-full bg-[repeating-linear-gradient(90deg,transparent_0_9px,rgb(255_255_255/0.45)_9px_10px)]" />
                <span
                  className="anim-rise absolute -top-2 grid -translate-x-1/2 place-items-center"
                  style={{ left: `${posisi(cuaca.suhu)}%`, "--d": "400ms" } as CSSProperties}
                  aria-hidden
                >
                  <span className="h-7 w-1.5 rounded-full bg-fg ring-2 ring-white" />
                </span>
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-medium text-muted num">
                {[20, 24, 28, 32, 36].map((t) => (
                  <span key={t}>{t}°</span>
                ))}
              </div>
            </div>
          )}
          <p className="relative mt-3 text-xs text-muted">
            {hujan ? "Diprakirakan hujan cukup lebat. Pengairan bisa ditunda." : "Tidak ada prakiraan hujan lebat. Pengairan mengikuti kondisi tanah."}
          </p>
        </>
      )}
    </Card>
  );
}

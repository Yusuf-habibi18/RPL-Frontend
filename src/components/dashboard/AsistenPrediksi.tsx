import { Bot, Sparkles } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { GaugeSetengah } from "@/components/viz/GaugeSetengah";
import { LeafHologram } from "@/components/viz/LeafHologram";
import type { TanamAktif } from "@/lib/data/lahan";
import type { ItemRekomendasi } from "@/lib/data/rekomendasi";
import { cn } from "@/lib/cn";
import { formatAngka, formatBerat, formatTanggal } from "@/lib/format";

function Gelembung({ children, d }: { children: ReactNode; d: number }) {
  return (
    <li className="anim-rise flex items-start gap-2" style={{ "--d": `${d}ms` } as CSSProperties}>
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sidebar text-lime ring-2 ring-lime/30">
        <Bot className="size-4" aria-hidden />
      </span>
      <p className="rounded-2xl rounded-tl-md border border-line bg-soft/70 px-3 py-2 text-sm leading-relaxed">{children}</p>
    </li>
  );
}

/**
 * Panel "asisten" prediksi panen: gauge progres menuju panen + pesan ringkas dari prediksi ML
 * (FR-24) atau estimasi HST bila ML belum tersedia, dan saran tindakan teratas.
 */
export function AsistenPrediksi({
  tanam,
  luasHa,
  saran,
  className,
}: {
  tanam: TanamAktif | null;
  luasHa: number;
  saran?: ItemRekomendasi;
  className?: string;
}) {
  const p = tanam?.prediksi ?? null;
  const progres = tanam ? Math.min(100, (tanam.hst / tanam.umurPanenHst) * 100) : 0;

  return (
    <Card className={cn("relative overflow-hidden p-5", className)}>
      <LeafHologram className="pointer-events-none absolute -right-10 -top-10 size-44 opacity-30" />
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-[linear-gradient(135deg,#16834A,#A3E635)] text-white shadow-[0_8px_18px_-8px_rgb(22_131_74/0.8)]">
            <Sparkles className="size-[18px]" aria-hidden />
          </span>
          <div>
            <h2 className="font-semibold leading-tight">Asisten prediksi</h2>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <span className="anim-pulse inline-block size-1.5 rounded-full bg-success text-success" aria-hidden />
              Memantau lahan Anda
            </p>
          </div>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-bold",
            p ? "bg-sidebar text-lime" : "bg-soft text-muted ring-1 ring-line",
          )}
        >
          {p ? "Model ML" : "Estimasi HST"}
        </span>
      </div>

      {!tanam ? (
        <p className="relative mt-5 text-sm text-muted">Belum ada tanaman aktif. Catat data tanam untuk mendapatkan prediksi panen.</p>
      ) : (
        <div className="relative mt-4 grid items-center gap-4 sm:grid-cols-[minmax(0,13rem)_1fr] lg:grid-cols-1 2xl:grid-cols-[minmax(0,13rem)_1fr]">
          <GaugeSetengah nilai={progres} label="Menuju panen" sub={`HST ${tanam.hst} dari ${tanam.umurPanenHst}`} />
          <ul className="space-y-2.5" aria-label="Pesan asisten">
            {p ? (
              <>
                <Gelembung d={200}>
                  Panen diperkirakan <b>{formatTanggal(p.tanggal, "long")}</b>
                  {p.tanggalAwal && p.tanggalAkhir && (
                    <span className="text-muted">
                      {" "}
                      (rentang {formatTanggal(p.tanggalAwal)} – {formatTanggal(p.tanggalAkhir)})
                    </span>
                  )}
                  .
                </Gelembung>
                {p.perkiraanKg !== null && (
                  <Gelembung d={420}>
                    Perkiraan hasil <b>±{formatBerat(p.perkiraanKg)}</b> dari {formatAngka(luasHa, 2)} ha
                    {p.kgMin !== null && p.kgMaks !== null && (
                      <span className="text-muted">
                        {" "}
                        ({formatBerat(p.kgMin)} – {formatBerat(p.kgMaks)})
                      </span>
                    )}
                    {p.produktivitasTonHa !== null && <span className="text-muted">, setara {formatAngka(p.produktivitasTonHa, 1)} ton/ha</span>}.
                  </Gelembung>
                )}
              </>
            ) : (
              <>
                <Gelembung d={200}>
                  Estimasi panen <b>{tanam.estimasiPanen ? formatTanggal(tanam.estimasiPanen, "long") : "–"}</b>{" "}
                  <span className="text-muted">(umur baku {tanam.varietas})</span>.
                </Gelembung>
                <Gelembung d={420}>{tanam.keteranganPrediksi ?? "Prediksi ML tersedia saat tanaman berumur 60 HST."}</Gelembung>
              </>
            )}
            {saran && (
              <Gelembung d={640}>
                Saran hari ini: <b>{saran.tindakan}</b>
              </Gelembung>
            )}
          </ul>
        </div>
      )}
      {p && (
        <p className="relative mt-4 text-[11px] text-muted">
          Model dilatih dari data sintetis{p.versiModel ? ` · versi ${p.versiModel}` : ""}. Akurasi di lahan nyata belum teruji.
        </p>
      )}
    </Card>
  );
}

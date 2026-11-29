import Link from "next/link";
import { CalendarCheck2, Flag, Hourglass, Wheat } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { IlustrasiMenujuPanen, xUntukHst } from "@/components/viz/IlustrasiMenujuPanen";
import { cn } from "@/lib/cn";
import type { BarisTanam } from "@/lib/data/panen";
import { formatAngka, formatBerat, formatTanggalPendek, judulKata } from "@/lib/format";
import { SNAPSHOT_HST } from "@/lib/ml/fitur-panen";

/** Produktivitas acuan (ton/ha) untuk menskalakan karung gabah di ilustrasi. */
const PRODUKTIVITAS_ACUAN = 5;

function Kotak({ ikon, label, nilai, ket }: { ikon: ReactNode; label: string; nilai: ReactNode; ket?: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-bg/50 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-xs text-muted [&>svg]:size-3.5">
        {ikon}
        {label}
      </p>
      <p className="mt-0.5 text-base font-bold leading-snug sm:text-lg">{nilai}</p>
      {ket && <p className="text-[11px] text-muted">{ket}</p>}
    </div>
  );
}

/**
 * Kartu prediksi panen bergambar: perjalanan padi dari bibit sampai panen, posisi hari ini,
 * bendera tanggal panen (prediksi ML atau estimasi HST), dan karung gabah dengan perkiraan hasil.
 */
export function PanelPrediksiPanen({
  tanam,
  semuaAktif,
  hrefTanam,
}: {
  tanam: BarisTanam;
  semuaAktif: BarisTanam[];
  hrefTanam: (id: string) => string;
}) {
  const p = tanam.prediksi;
  const kg = p?.perkiraanKg ?? null;
  const produktivitas = p?.produktivitasTonHa ?? (kg !== null ? kg / tanam.luasTanamHa / 1000 : null);
  const posKini = (xUntukHst(tanam.hst, tanam.umurPanenHst) / 900) * 100;
  const sisa = tanam.sisaHari;

  return (
    <Card className="relative overflow-hidden p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Perjalanan menuju panen</p>
          <h2 className="mt-0.5 text-xl font-bold tracking-tight sm:text-2xl">{tanam.lahan}</h2>
          <p className="mt-0.5 text-sm text-muted">
            {tanam.varietas} · {formatAngka(tanam.luasTanamHa, 2)} ha · tanam {tanam.tanggalTanamLabel} · fase {judulKata(tanam.fase).toLowerCase()}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold",
            p ? "bg-sidebar text-lime" : "border border-line bg-card text-muted",
          )}
        >
          {p ? "Prediksi model ML" : "Estimasi aturan HST"}
        </span>
      </div>

      <div className="@container relative -mx-2 mt-3">
        <IlustrasiMenujuPanen
          hst={tanam.hst}
          umurPanenHst={tanam.umurPanenHst}
          adaPerkiraanKg={kg !== null}
          skalaKarung={produktivitas ? produktivitas / PRODUKTIVITAS_ACUAN : 1}
          className="h-auto w-full"
        />
        {/* Label hari ini mengikuti posisi penanda di lintasan */}
        <span
          className="glass absolute top-[13%] -translate-x-1/2 whitespace-nowrap rounded-full font-semibold gap-[clamp(4px,1cqw,8px)] px-[clamp(6px,1.6cqw,12px)] py-[clamp(2px,0.8cqw,6px)] text-[clamp(9px,1.85cqw,14px)]"
          style={{ left: `${Math.min(88, Math.max(10, posKini))}%` }}
        >
          <span className="mr-[0.5em] inline-block size-[0.55em] rounded-full bg-primary align-middle" aria-hidden />
          Hari ini · HST {tanam.hst}
        </span>
        {/* Label panen di atas bendera */}
        <div className="glass anim-bob absolute right-[2%] top-[3%] rounded-[clamp(10px,2cqw,16px)] px-[clamp(6px,1.4cqw,12px)] py-[clamp(4px,1cqw,8px)] text-right">
          <p className="flex items-center justify-end gap-[0.4em] text-[clamp(8px,1.4cqw,12px)] font-semibold text-warning">
            <Flag className="size-[1.1em]" aria-hidden /> Panen
          </p>
          <p className="text-[clamp(10px,1.8cqw,16px)] font-bold">{tanam.estimasiLabel ?? "–"}</p>
          <p className="text-[clamp(8px,1.4cqw,12px)] text-muted">{kg !== null ? `±${formatBerat(kg)} gabah` : "Hasil: tunggu prediksi ML"}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
        <Kotak
          ikon={<Hourglass />}
          label="Sisa waktu"
          nilai={sisa === null ? "–" : sisa > 0 ? `${sisa} hari lagi` : "Masa panen"}
          ket={`HST ${tanam.hst} dari ${tanam.umurPanenHst} (umur ${tanam.varietas})`}
        />
        <Kotak
          ikon={<CalendarCheck2 />}
          label="Perkiraan tanggal panen"
          nilai={tanam.estimasiLabel ?? "–"}
          ket={
            p?.tanggalAwal && p.tanggalAkhir
              ? `Rentang ${formatTanggalPendek(p.tanggalAwal)} – ${formatTanggalPendek(p.tanggalAkhir)} · aturan HST ${tanam.estimasiAturanLabel ?? "–"}`
              : "Tanggal tanam + umur baku varietas"
          }
        />
        <Kotak
          ikon={<Wheat />}
          label="Perkiraan hasil"
          nilai={kg !== null ? `±${formatBerat(kg)}` : "Belum tersedia"}
          ket={
            kg !== null
              ? `${p?.kgMin != null && p.kgMaks != null ? `${formatBerat(p.kgMin)} – ${formatBerat(p.kgMaks)} · ` : ""}${produktivitas ? `${formatAngka(produktivitas, 2)} ton/ha` : ""}`
              : tanam.hst < SNAPSHOT_HST
                ? `Prediksi ML tersedia mulai ${SNAPSHOT_HST} HST (${SNAPSHOT_HST - tanam.hst} hari lagi)`
                : "Tekan \"Perbarui prediksi\" di kartu tanaman"
          }
        />
      </div>

      {semuaAktif.length > 1 && (
        <nav aria-label="Pilih tanaman" className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap">
          {semuaAktif.map((b) => {
            const aktif = b.id === tanam.id;
            return (
              <Link
                key={b.id}
                href={hrefTanam(b.id)}
                scroll={false}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                  aktif ? "border-sidebar bg-sidebar text-white" : "border-line bg-card text-fg hover:border-primary/40",
                )}
              >
                {b.lahan}
                <span className={cn("rounded-full px-1.5 text-xs font-bold num", aktif ? "bg-white/20" : "bg-soft text-primary")}>
                  {b.sisaHari !== null ? (b.sisaHari > 0 ? `${b.sisaHari} hr` : "panen") : `HST ${b.hst}`}
                </span>
              </Link>
            );
          })}
        </nav>
      )}
    </Card>
  );
}

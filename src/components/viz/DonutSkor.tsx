import type { CSSProperties } from "react";
import { AngkaBerjalan } from "@/components/viz/AngkaBerjalan";

export interface BagianSkor {
  label: string;
  /** 0-100; null = belum ada data */
  nilai: number | null;
  warna: string;
}

const JARI = [64, 51, 38];
const TEBAL = 9;

/**
 * Donut bercincin: tiap cincin = satu bagian (mis. % waktu kelembapan dalam batas aman),
 * angka besar di tengah = skor keseluruhan. Cincin tergambar perlahan saat muncul.
 */
export function DonutSkor({ skor, bagian, label = "Skor lahan" }: { skor: number | null; bagian: BagianSkor[]; label?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center lg:flex-col xl:flex-row">
      <div className="relative size-44 shrink-0">
        <svg viewBox="0 0 160 160" className="size-full -rotate-90" role="img" aria-label={`${label} ${skor ?? "–"}%`}>
          {bagian.slice(0, JARI.length).map((b, i) => {
            const r = JARI[i];
            const k = 2 * Math.PI * r;
            const v = Math.max(0, Math.min(100, b.nilai ?? 0));
            return (
              <g key={b.label}>
                <circle cx="80" cy="80" r={r} fill="none" stroke="#E8F5EC" strokeWidth={TEBAL} />
                {b.nilai !== null && (
                  <circle
                    cx="80"
                    cy="80"
                    r={r}
                    fill="none"
                    stroke={b.warna}
                    strokeWidth={TEBAL}
                    strokeLinecap="round"
                    strokeDasharray={k}
                    strokeDashoffset={k * (1 - v / 100)}
                    className="anim-draw"
                    style={{ "--panjang": k, "--d": `${150 + i * 180}ms` } as CSSProperties}
                  />
                )}
              </g>
            );
          })}
          {/* cincin HUD tipis berputar */}
          <circle cx="80" cy="80" r="76" fill="none" stroke="#16834A" strokeOpacity="0.25" strokeDasharray="1 5" className="anim-putar-pelan" />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <p className="text-[11px] font-medium text-muted">{label}</p>
          <p className="text-3xl font-bold tracking-tight">
            {skor === null ? "–" : <AngkaBerjalan nilai={skor} />}
            {skor !== null && <span className="text-lg">%</span>}
          </p>
        </div>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {bagian.map((b) => (
          <li key={b.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-muted">
              <span className="size-2.5 rounded-full" style={{ background: b.warna }} aria-hidden />
              {b.label}
            </span>
            <span className="font-semibold num">{b.nilai === null ? "–" : `${Math.round(b.nilai)}%`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

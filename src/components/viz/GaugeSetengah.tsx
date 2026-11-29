"use client";

import { useId, type CSSProperties } from "react";
import { AngkaBerjalan } from "@/components/viz/AngkaBerjalan";

/** Gauge setengah lingkaran 0-100 dengan gradasi hijau-lime, jarum, dan skala titik. */
export function GaugeSetengah({ nilai, label, sub }: { nilai: number; label: string; sub?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const v = Math.max(0, Math.min(100, nilai));
  const r = 70;
  const panjang = Math.PI * r;
  const sudut = Math.PI * (1 - v / 100);
  const jarum = { x: 90 + Math.cos(sudut) * (r - 16), y: 90 - Math.sin(sudut) * (r - 16) };

  return (
    <div className="relative mx-auto w-full max-w-56">
      <svg viewBox="0 0 180 104" className="w-full" role="img" aria-label={`${label} ${Math.round(v)}%`}>
        <defs>
          <linearGradient id={`gs-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#16834A" />
            <stop offset="0.6" stopColor="#20B66A" />
            <stop offset="1" stopColor="#A3E635" />
          </linearGradient>
        </defs>
        {/* skala titik */}
        {Array.from({ length: 21 }, (_, i) => {
          const a = Math.PI * (1 - i / 20);
          const r1 = r + 9;
          const r2 = r + (i % 5 === 0 ? 14 : 11);
          return (
            <path
              key={i}
              d={`M${90 + Math.cos(a) * r1} ${90 - Math.sin(a) * r1} L${90 + Math.cos(a) * r2} ${90 - Math.sin(a) * r2}`}
              stroke="#718078"
              strokeOpacity={i / 20 <= v / 100 ? 0.65 : 0.25}
              strokeWidth={i % 5 === 0 ? 1.6 : 1}
            />
          );
        })}
        <path d={`M${90 - r} 90 A ${r} ${r} 0 0 1 ${90 + r} 90`} fill="none" stroke="#E8F5EC" strokeWidth="14" strokeLinecap="round" />
        <path
          d={`M${90 - r} 90 A ${r} ${r} 0 0 1 ${90 + r} 90`}
          fill="none"
          stroke={`url(#gs-${id})`}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={panjang}
          strokeDashoffset={panjang * (1 - v / 100)}
          className="anim-draw"
          style={{ "--panjang": panjang } as CSSProperties}
        />
        <path d={`M90 90 L${jarum.x} ${jarum.y}`} stroke="#123B28" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="90" cy="90" r="5" fill="#123B28" />
        <circle cx="90" cy="90" r="2" fill="#A3E635" />
      </svg>
      <div className="-mt-3 text-center">
        <p className="text-3xl font-bold tracking-tight">
          <AngkaBerjalan nilai={v} />
          <span className="text-lg">%</span>
        </p>
        <p className="text-xs font-medium text-muted">{label}</p>
        {sub && <p className="text-[11px] text-muted">{sub}</p>}
      </div>
    </div>
  );
}

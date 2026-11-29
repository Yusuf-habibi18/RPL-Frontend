import type { ReactNode } from "react";
import { DefsDaun, gambarRumpun } from "@/components/viz/IlustrasiSawah";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Posisi x pada lintasan untuk umur tanaman `h` (HST). Lintasan 80 → 780; panen di ujung kanan. */
export const X_AWAL = 80;
export const X_PANEN = 780;
export const xUntukHst = (h: number, umur: number) => X_AWAL + Math.min(1, Math.max(0, h / Math.max(umur, 1))) * (X_PANEN - X_AWAL);

interface Tahap {
  label: string;
  h: number;
  fase: "VEGETATIF" | "GENERATIF" | "PEMATANGAN";
  skala: number;
}

/** Tahap pertumbuhan padi yang digambar sepanjang lintasan (perkiraan HST relatif terhadap umur varietas). */
export function tahapPadi(umur: number): Tahap[] {
  return [
    { label: "Bibit", h: 5, fase: "VEGETATIF", skala: 0.3 },
    { label: "Anakan", h: Math.round(umur * 0.27), fase: "VEGETATIF", skala: 0.6 },
    { label: "Bunting", h: Math.round(umur * 0.55), fase: "GENERATIF", skala: 0.8 },
    { label: "Pengisian bulir", h: Math.round(umur * 0.82), fase: "PEMATANGAN", skala: 0.92 },
  ];
}

/** Ikatan padi hasil panen (berkas batang menguning diikat di tengah). */
function IkatanPadi({ x, y, s, i }: { x: number; y: number; s: number; i: number }) {
  const batang: ReactNode[] = [];
  for (let k = 0; k < 11; k++) {
    const t = k / 10 - 0.5;
    batang.push(
      <path key={k} d={`M${r1(x + t * 10 * s)} ${y} Q${r1(x + t * 4 * s)} ${r1(y - 30 * s)} ${r1(x + t * 26 * s)} ${r1(y - 62 * s)}`} stroke={k % 2 ? "#D9B44A" : "#C99A2E"} strokeWidth={1.8 * s} fill="none" strokeLinecap="round" />,
    );
  }
  return (
    <g className="anim-goyang" style={{ ["--d" as string]: `${-i * 900}ms` }}>
      {batang}
      {[-1, 0, 1].map((a) => (
        <ellipse key={a} cx={r1(x + a * 12 * s)} cy={r1(y - 62 * s)} rx={r1(5 * s)} ry={r1(8 * s)} fill="#E2B33C" transform={`rotate(${a * 25} ${r1(x + a * 12 * s)} ${r1(y - 62 * s)})`} />
      ))}
      <rect x={r1(x - 7 * s)} y={r1(y - 28 * s)} width={r1(14 * s)} height={r1(4 * s)} rx="1.5" fill="#8B6A2B" />
    </g>
  );
}

/** Karung gabah. `pasti` = ada perkiraan kg dari model; bila tidak, karung digambar putus-putus. */
function KarungGabah({ x, y, s, pasti }: { x: number; y: number; s: number; pasti: boolean }) {
  const w = 54 * s;
  const h = 64 * s;
  return (
    <g opacity={pasti ? 1 : 0.6}>
      <ellipse cx={x} cy={y + 2} rx={r1(w * 0.62)} ry={r1(5 * s)} fill="#123B28" opacity="0.15" />
      <path
        d={`M${r1(x - w / 2)} ${y} Q${r1(x - w / 2 - 6 * s)} ${r1(y - h * 0.55)} ${r1(x - w * 0.32)} ${r1(y - h)} Q${x} ${r1(y - h - 8 * s)} ${r1(x + w * 0.32)} ${r1(y - h)} Q${r1(x + w / 2 + 6 * s)} ${r1(y - h * 0.55)} ${r1(x + w / 2)} ${y} Q${x} ${r1(y + 5 * s)} ${r1(x - w / 2)} ${y} Z`}
        fill="#EAD7A2"
        stroke="#B9975A"
        strokeWidth="1.4"
        strokeDasharray={pasti ? undefined : "4 3"}
      />
      <path d={`M${r1(x - w * 0.3)} ${r1(y - h + 2)} Q${x} ${r1(y - h + 8 * s)} ${r1(x + w * 0.3)} ${r1(y - h + 2)}`} stroke="#8B6A2B" strokeWidth="2" fill="none" />
      {/* Gabah menyembul di mulut karung */}
      {pasti &&
        [-2, -1, 0, 1, 2].map((k) => (
          <ellipse key={k} cx={r1(x + k * 5 * s)} cy={r1(y - h - 3 * s + Math.abs(k) * 1.5)} rx={r1(2.4 * s)} ry={r1(3.6 * s)} fill="#E2B33C" />
        ))}
      <text x={x} y={r1(y - h * 0.38)} textAnchor="middle" fontSize={r1(11 * s)} fontWeight="700" fill="#7A5A1F" fontFamily="system-ui, sans-serif">
        {pasti ? "GABAH" : "?"}
      </text>
    </g>
  );
}

/**
 * Ilustrasi "perjalanan menuju panen": tahap pertumbuhan padi sepanjang lintasan dari bibit
 * sampai panen, penanda posisi hari ini, tanaman yang belum dilalui digambar samar, dan di ujung:
 * bendera panen, ikatan padi, serta karung gabah (ukurannya mengikuti perkiraan produktivitas).
 */
export function IlustrasiMenujuPanen({
  hst,
  umurPanenHst,
  adaPerkiraanKg,
  skalaKarung = 1,
  className,
}: {
  hst: number;
  umurPanenHst: number;
  /** true bila ada perkiraan hasil (kg) dari model ML. */
  adaPerkiraanKg: boolean;
  /** 0,8–1,25: perkiraan produktivitas relatif terhadap rata-rata. */
  skalaKarung?: number;
  className?: string;
}) {
  const xKini = xUntukHst(hst, umurPanenHst);
  const tahap = tahapPadi(umurPanenHst);
  const s = Math.min(1.25, Math.max(0.8, skalaKarung));
  const permukaan = "M40 228 Q450 240 870 228 L846 204 Q450 196 64 204 Z";

  return (
    <svg viewBox="0 0 900 300" className={className} role="img" aria-label={`Perjalanan menuju panen: hari ke-${hst} dari ${umurPanenHst} hari`}>
      <defs>
        <DefsDaun />
        <linearGradient id="mp-tanah" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6B4C36" />
          <stop offset="1" stopColor="#3B281D" />
        </linearGradient>
        {/* Permukaan: tergenang di awal (vegetatif), mengering keemasan menjelang panen */}
        <linearGradient id="mp-permukaan" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5DA7E0" stopOpacity="0.75" />
          <stop offset="0.55" stopColor="#5DA7E0" stopOpacity="0.35" />
          <stop offset="0.8" stopColor="#B8955A" stopOpacity="0.4" />
          <stop offset="1" stopColor="#D9B44A" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* Langit: matahari & awan */}
      <g transform="translate(118 52)">
        <g className="anim-putar-pelan">
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x="-1.5" y="-34" width="3" height="9" rx="1.5" fill="#FBBF24" opacity="0.7" transform={`rotate(${i * 36})`} />
          ))}
        </g>
        <circle r="19" fill="#FCD34D" />
      </g>
      <g fill="#FFFFFF" className="anim-drift">
        <ellipse cx="300" cy="46" rx="34" ry="11" opacity="0.9" />
        <ellipse cx="322" cy="38" rx="20" ry="10" opacity="0.9" />
        <ellipse cx="610" cy="60" rx="28" ry="9" opacity="0.8" />
      </g>

      {/* Petak memanjang */}
      <ellipse cx="455" cy="282" rx="420" ry="10" fill="#123B28" opacity="0.07" />
      <path d="M40 228 Q450 240 870 228 L868 262 Q450 276 42 262 Z" fill="url(#mp-tanah)" />
      <path d={permukaan} fill="#4B3627" />
      <path d={permukaan} fill="url(#mp-permukaan)" />

      {/* Lintasan waktu di muka tanah: sudah dilalui (hijau) dan sisa (putus-putus, beranimasi) */}
      <path d={`M${X_AWAL} 249 H${r1(xKini)}`} stroke="#A3E635" strokeWidth="5" strokeLinecap="round" />
      <path d={`M${r1(xKini)} 249 H${X_PANEN}`} stroke="#FCD34D" strokeWidth="3" strokeDasharray="6 8" strokeLinecap="round" className="anim-flow" />

      {/* Tahap pertumbuhan; tahap yang belum dilalui digambar samar */}
      {tahap.map((t, i) => {
        const x = xUntukHst(t.h, umurPanenHst);
        const lewat = hst >= t.h;
        return (
          <g key={t.label} opacity={lewat ? 1 : 0.38}>
            {gambarRumpun({ x, y: 216, skala: t.skala, i: 40 + i }, t.fase, false, false)}
            <circle cx={r1(x)} cy="249" r="5" fill={lewat ? "#16834A" : "#FFFFFF"} stroke={lewat ? "#FFFFFF" : "#D9B44A"} strokeWidth="2" />
            <text x={r1(x)} y="293" textAnchor="middle" fontSize="13" fontWeight="600" className="mp-label" fill={lewat ? "#17251D" : "#718078"} fontFamily="system-ui, sans-serif">
              {t.label}
            </text>
          </g>
        );
      })}

      {/* Ujung panen: bendera, ikatan padi, karung gabah */}
      <g>
        <line x1={X_PANEN} y1="249" x2={X_PANEN} y2="118" stroke="#8B6A2B" strokeWidth="3" strokeLinecap="round" />
        <path d={`M${X_PANEN} 120 L${X_PANEN + 34} 132 L${X_PANEN} 144 Z`} fill="#F59E0B" className="anim-goyang" />
        <circle cx={X_PANEN} cy="249" r="6.5" fill={hst >= umurPanenHst ? "#16834A" : "#F59E0B"} stroke="#FFFFFF" strokeWidth="2" />
        <text x={X_PANEN} y="293" textAnchor="middle" fontSize="13" fontWeight="700" className="mp-label" fill="#B45309" fontFamily="system-ui, sans-serif">
          Panen
        </text>
        <IkatanPadi x={812} y={220} s={0.9} i={0} />
        <IkatanPadi x={832} y={224} s={1} i={1} />
        <KarungGabah x={846 - 4 * s} y={240} s={s * 0.9} pasti={adaPerkiraanKg} />
      </g>

      {/* Penanda hari ini */}
      <line x1={r1(xKini)} y1="72" x2={r1(xKini)} y2="243" stroke="#16834A" strokeWidth="1.6" strokeDasharray="4 4" />
      <circle cx={r1(xKini)} cy="249" r="12" fill="#16834A" opacity="0.25" className="anim-ping" />
      <circle cx={r1(xKini)} cy="249" r="7.5" fill="#16834A" stroke="#FFFFFF" strokeWidth="2.5" />
    </svg>
  );
}

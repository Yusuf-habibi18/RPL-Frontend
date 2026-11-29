"use client";

import { CircleCheck, Map as IkonPeta, TriangleAlert } from "lucide-react";
import { useId, type CSSProperties } from "react";
import { WARNA_STATUS } from "@/components/ui/status";
import type { StatusKondisi } from "@/types";

export interface PetakPeta {
  id: string;
  nama: string;
  status: StatusKondisi;
  kelembapan: number | null;
  href: string;
}

// ─────────────────────────── Tata letak petak (viewBox 400 × 700, 3 kolom × 5 baris) ───────────────────────────

const XS = [-30, 128, 262, 430];
const YS = [-40, 110, 260, 430, 590, 740];
/** Titik grid sedikit miring agar terlihat seperti foto udara, bukan tabel. */
const titik = (i: number, j: number) => ({ x: XS[i] + j * 7, y: YS[j] + i * 6 });

interface Petak {
  i: number;
  j: number;
  sudut: { x: number; y: number }[];
  pusat: { x: number; y: number };
}

const PETAK: Petak[] = [];
for (let j = 0; j < 5; j++) {
  for (let i = 0; i < 3; i++) {
    const asli = [titik(i, j), titik(i + 1, j), titik(i + 1, j + 1), titik(i, j + 1)];
    const pusat = { x: asli.reduce((s, p) => s + p.x, 0) / 4, y: asli.reduce((s, p) => s + p.y, 0) / 4 };
    // Diperkecil sedikit ke arah pusat → celah antarpetak menjadi jalan tanah.
    const sudut = asli.map((p) => ({ x: pusat.x + (p.x - pusat.x) * 0.93, y: pusat.y + (p.y - pusat.y) * 0.95 }));
    PETAK.push({ i, j, sudut, pusat });
  }
}
const indeks = (i: number, j: number) => j * 3 + i;
/** Petak lahan terpilih selalu di tengah; lahan lain mengisi sekelilingnya. */
const URUTAN_SLOT = [
  indeks(1, 2), indeks(0, 2), indeks(2, 2), indeks(1, 1), indeks(1, 3), indeks(0, 1), indeks(2, 1),
  indeks(0, 3), indeks(2, 3), indeks(1, 0), indeks(1, 4), indeks(0, 0), indeks(2, 0), indeks(0, 4), indeks(2, 4),
];
const poligon = (p: Petak) => p.sudut.map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(" ");
const GATEWAY = titik(2, 3);

const WARNA_TANAMAN = ["#4C9A3F", "#5FAE46", "#3F8A39", "#79B84C", "#8FC057", "#56A142", "#6BAF48", "#468F3B", "#9BC85E"];
const SUDUT_BARIS = [20, -25, 65, 0, 40, -60, 10, 75, -40];

/**
 * Angka semu 0..1 yang tetap (bukan acak) agar gambar sama persis di server dan browser.
 * Memakai hitungan bilangan bulat (bukan Math.sin yang hasil desimalnya bisa beda antar-mesin).
 */
const semu = (a: number, b: number) => {
  let h = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h % 1000) / 1000;
};

function warnaPanas(v: number, min: number, maks: number) {
  if (v < min - 10) return "#EF4444";
  if (v < min) return "#F59E0B";
  if (v <= maks) return "#A3E635";
  return "#38BDF8";
}

const LABEL_STATUS: Record<StatusKondisi, string> = {
  SEHAT: "Sehat",
  WASPADA: "Perlu perhatian",
  KRITIS: "Kritis",
  TANPA_DATA: "Tanpa data",
  KOSONG: "Kosong",
};

// ─────────────────────────── Komponen ───────────────────────────

/**
 * Peta lahan digital ("digital farm grid"): petak sawah dari udara, lahan milik petani berwarna
 * sesuai status, peta panas kelembapan + radar pindai di lahan terpilih, dan jaringan sensor IoT
 * dengan paket data. Ilustratif (bukan peta GIS): posisi petak tidak mewakili lokasi sebenarnya.
 */
export function PetaLahanDigital({
  petak,
  aktifId,
  ambangKelembapan = { min: 60, maks: 100 },
}: {
  petak: PetakPeta[];
  aktifId: string;
  ambangKelembapan?: { min: number; maks: number };
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const urut = [...petak.filter((p) => p.id === aktifId), ...petak.filter((p) => p.id !== aktifId)].slice(0, URUTAN_SLOT.length);
  const milik = new Map(urut.map((p, k) => [URUTAN_SLOT[k], p]));
  const pusatAktif = PETAK[URUTAN_SLOT[0]].pusat;
  const aktif = urut[0];
  const perhatian = petak.filter((p) => p.status === "WASPADA" || p.status === "KRITIS").length;

  const ringkasan = `Peta lahan: ${petak.length} lahan, ${perhatian} perlu perhatian. Lahan terpilih ${aktif?.nama ?? "-"}, kelembapan ${
    aktif?.kelembapan ?? "tidak diketahui"
  }%.`;

  return (
    <div className="relative h-full min-h-[520px] overflow-hidden rounded-3xl bg-[#C9B98F]">
      <svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" role="img" aria-label={ringkasan}>
        <defs>
          {WARNA_TANAMAN.map((w, k) => (
            <pattern key={k} id={`${uid}-baris-${k}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform={`rotate(${SUDUT_BARIS[k]})`}>
              <rect width="7" height="7" fill={w} />
              <rect width="3" height="7" fill="#24561F" fillOpacity="0.28" />
            </pattern>
          ))}
          <linearGradient id={`${uid}-sapu`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#A3E635" stopOpacity="0" />
            <stop offset="1" stopColor="#A3E635" stopOpacity="0.55" />
          </linearGradient>
          <radialGradient id={`${uid}-vignette`} cx="0.5" cy="0.45" r="0.75">
            <stop offset="0.6" stopColor="#0B2416" stopOpacity="0" />
            <stop offset="1" stopColor="#0B2416" stopOpacity="0.45" />
          </radialGradient>
          <clipPath id={`${uid}-klip-aktif`}>
            <polygon points={poligon(PETAK[URUTAN_SLOT[0]])} />
          </clipPath>
        </defs>

        {/* Petak sawah */}
        {PETAK.map((p, k) => (
          <polygon key={k} points={poligon(p)} fill={`url(#${uid}-baris-${k % WARNA_TANAMAN.length})`} />
        ))}

        {/* Saluran irigasi dengan aliran air */}
        <path d={`M${titik(1, 0).x} ${titik(1, 0).y} L${titik(1, 5).x} ${titik(1, 5).y}`} stroke="#6FB7CF" strokeWidth="5" />
        <path
          d={`M${titik(1, 0).x} ${titik(1, 0).y} L${titik(1, 5).x} ${titik(1, 5).y}`}
          stroke="#D6F3FF"
          strokeWidth="1.6"
          strokeDasharray="5 9"
          className="anim-flow"
        />

        {/* Pepohonan di tepi jalan */}
        {[
          [titik(2, 1), 5],
          [titik(1, 4), 4],
          [titik(3, 2), 6],
          [titik(2, 4), 5],
          [titik(0, 3), 4],
        ].map(([t, n], a) => {
          const p = t as { x: number; y: number };
          return Array.from({ length: n as number }, (_, b) => (
            <circle key={`${a}-${b}`} cx={p.x - 14 + b * 7 + semu(a, b) * 4} cy={p.y + (semu(b, a) - 0.5) * 10} r={4 + semu(a + 3, b) * 2.5} fill="#2D5E2A" />
          ));
        })}

        {/* Lahan milik petani: warna & garis sesuai status */}
        {[...milik.entries()].map(([slot, l]) => {
          const p = PETAK[slot];
          const warna = WARNA_STATUS[l.status];
          const dipilih = l.id === aktifId;
          return (
            <a key={l.id} href={l.href} aria-label={`${l.nama}: ${LABEL_STATUS[l.status]}`}>
              <polygon points={poligon(p)} fill={warna} fillOpacity={dipilih ? 0.08 : 0.2} className="transition-opacity hover:opacity-80" />
              {dipilih && <polygon points={poligon(p)} fill="none" stroke="#A3E635" strokeOpacity="0.35" strokeWidth="9" />}
              <polygon
                points={poligon(p)}
                fill="none"
                stroke={dipilih ? "#A3E635" : warna}
                strokeWidth={dipilih ? 2.6 : 2}
                strokeDasharray={dipilih ? undefined : "6 4"}
              />
            </a>
          );
        })}

        {/* Peta panas kelembapan di lahan terpilih */}
        {aktif && (
          <g clipPath={`url(#${uid}-klip-aktif)`} pointerEvents="none">
            {Array.from({ length: 9 }, (_, a) =>
              Array.from({ length: 11 }, (_, b) => {
                const x = pusatAktif.x - 80 + a * 18;
                const y = pusatAktif.y - 95 + b * 18;
                const v = (aktif.kelembapan ?? ambangKelembapan.min + 5) + (semu(a, b) - 0.5) * 22;
                return (
                  <rect
                    key={`${a}-${b}`}
                    x={x}
                    y={y}
                    width="17"
                    height="17"
                    rx="2"
                    fill={warnaPanas(v, ambangKelembapan.min, ambangKelembapan.maks)}
                    fillOpacity={0.42}
                    className={semu(b, a) > 0.85 ? "anim-kedip" : undefined}
                    style={{ "--d": `${Math.round(semu(a + 7, b) * 1400)}ms` } as CSSProperties}
                  />
                );
              }),
            )}
          </g>
        )}

        {/* Radar pindai di lahan terpilih */}
        <g transform={`translate(${pusatAktif.x} ${pusatAktif.y})`} pointerEvents="none">
          {[28, 52, 76].map((r) => (
            <circle key={r} r={r} fill="none" stroke="#ECFCCB" strokeOpacity="0.55" strokeDasharray="3 5" />
          ))}
          <g className="anim-putar" style={{ transformOrigin: "0px 0px" }}>
            <path d={`M0 0 L76 0 A76 76 0 0 0 ${(76 * Math.cos(-0.75)).toFixed(1)} ${(76 * Math.sin(-0.75)).toFixed(1)} Z`} fill={`url(#${uid}-sapu)`} />
            <path d="M0 0 L76 0" stroke="#ECFCCB" strokeWidth="1.5" />
          </g>
        </g>

        {/* Jaringan sensor IoT: node di tiap lahan → gateway */}
        {[...milik.entries()].map(([slot, l], k) => {
          const p = PETAK[slot].pusat;
          return (
            <g key={l.id} pointerEvents="none">
              <path d={`M${p.x} ${p.y} L${GATEWAY.x} ${GATEWAY.y}`} stroke="#ECFCCB" strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="2 4" />
              <path
                d={`M${p.x} ${p.y} L${GATEWAY.x} ${GATEWAY.y}`}
                pathLength={100}
                stroke="#ECFCCB"
                strokeWidth="4"
                className="anim-paket"
                style={{ "--d": `${k * 700}ms`, "--durasi": "3.2s" } as CSSProperties}
              />
            </g>
          );
        })}
        {[...milik.entries()].map(([slot, l], k) => {
          const p = PETAK[slot].pusat;
          return (
            <g key={l.id} pointerEvents="none">
              <circle cx={p.x} cy={p.y} r="6" fill={WARNA_STATUS[l.status]} fillOpacity="0.55" className="anim-ping" style={{ "--d": `${k * 500}ms` } as CSSProperties} />
              <circle cx={p.x} cy={p.y} r="5.5" fill="#fff" stroke={WARNA_STATUS[l.status]} strokeWidth="2.5" />
            </g>
          );
        })}
        <g pointerEvents="none">
          <rect x={GATEWAY.x - 11} y={GATEWAY.y - 11} width="22" height="22" rx="7" fill="#123B28" stroke="#A3E635" strokeWidth="1.5" />
          <path d={`M${GATEWAY.x - 5} ${GATEWAY.y + 1} a 7 7 0 0 1 10 0 M${GATEWAY.x - 2.5} ${GATEWAY.y + 3.5} a 3.5 3.5 0 0 1 5 0`} fill="none" stroke="#A3E635" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx={GATEWAY.x} cy={GATEWAY.y + 6} r="1.3" fill="#A3E635" />
        </g>

        <rect width="400" height="700" fill={`url(#${uid}-vignette)`} pointerEvents="none" />

        {/* Label lahan lain (status) */}
        {[...milik.entries()].slice(1).map(([slot, l], k) => {
          const p = PETAK[slot].pusat;
          const teks = l.nama.length > 15 ? `${l.nama.slice(0, 14)}…` : l.nama;
          const lebar = teks.length * 6.2 + 30;
          return (
            <g key={l.id} transform={`translate(${p.x - lebar / 2} ${p.y + 14})`} pointerEvents="none">
              <g className="anim-bob" style={{ "--d": `${k * 600}ms` } as CSSProperties}>
                <rect width={lebar} height="22" rx="11" fill="#fff" fillOpacity="0.88" stroke="#fff" />
                <circle cx="12" cy="11" r="4" fill={WARNA_STATUS[l.status]} />
                <text x="21" y="15" fontSize="11" fontWeight="600" fill="#17251D">
                  {teks}
                </text>
              </g>
            </g>
          );
        })}

        {/* Label lahan terpilih */}
        {aktif && (
          <g transform={`translate(${pusatAktif.x - 78} ${pusatAktif.y - 92})`} pointerEvents="none">
            <g className="anim-bob">
              <rect width="156" height="46" rx="14" fill="#fff" fillOpacity="0.92" stroke="#A3E635" strokeOpacity="0.8" />
              <path d="M18 13c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9Z" fill="#2563EB" />
              <text x="30" y="20" fontSize="10.5" fill="#718078">
                Kelembapan tanah
              </text>
              <text x="30" y="37" fontSize="15" fontWeight="700" fill="#17251D">
                {aktif.kelembapan === null ? "Belum ada data" : `${aktif.kelembapan.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`}
              </text>
              <path d="M78 46 L78 60" stroke="#A3E635" strokeWidth="1.5" />
            </g>
          </g>
        )}
      </svg>

      {/* Garis pindai menyapu peta */}
      <div
        className="anim-scanline pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_45%,rgb(163_230_53/0.18)_50%,transparent_55%)]"
        aria-hidden
      />

      {/* Lapisan antarmuka */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold">
          <IkonPeta className="size-3.5 text-primary" aria-hidden />
          Peta lahan digital
          <span className="inline-flex items-center gap-1 rounded-full bg-sidebar px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-lime">
            <span className="anim-pulse inline-block size-1.5 rounded-full bg-lime text-lime" aria-hidden />
            LIVE
          </span>
        </span>
        <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold">
          {perhatian > 0 ? (
            <>
              <TriangleAlert className="size-3.5 text-warning" aria-hidden />
              {perhatian} lahan perlu perhatian
            </>
          ) : (
            <>
              <CircleCheck className="size-3.5 text-success" aria-hidden />
              Semua lahan aman
            </>
          )}
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
        {/* Minimap */}
        <div className="glass rounded-2xl p-1.5" aria-hidden>
          <svg viewBox="0 0 400 700" className="h-24 w-14 rounded-xl bg-[#C9B98F]">
            {PETAK.map((p, k) => {
              const l = milik.get(k);
              return <polygon key={k} points={poligon(p)} fill={l ? WARNA_STATUS[l.status] : "#5FAE46"} fillOpacity={l ? 0.85 : 0.55} />;
            })}
            <rect x="30" y="150" width="340" height="400" fill="none" stroke="#fff" strokeWidth="14" strokeOpacity="0.9" rx="20" />
          </svg>
        </div>
        <div className="glass flex flex-wrap justify-end gap-x-3 gap-y-1 rounded-2xl px-3 py-2 text-[11px] font-medium">
          {(["SEHAT", "WASPADA", "KRITIS"] as const).map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: WARNA_STATUS[s] }} />
              {LABEL_STATUS[s]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

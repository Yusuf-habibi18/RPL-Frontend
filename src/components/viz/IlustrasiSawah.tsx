import type { ReactNode } from "react";

/** Kondisi air petak yang digambar: kering (di bawah batas), cukup (dalam batas), tanpa data. */
export type KondisiAir = "KERING" | "CUKUP" | "TANPA_DATA";

/**
 * Angka semu 0..1 yang tetap (bukan acak) agar gambar sama setiap kali dirender.
 * Hitungan bilangan bulat, sama dengan PetaLahanDigital.
 */
const semu = (a: number, b: number) => {
  let h = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h % 1000) / 1000;
};
const r1 = (n: number) => Math.round(n * 10) / 10;

const WARNA_DAUN = {
  VEGETATIF: ["#3F9A3A", "#4FAE45", "#5DBB4C", "#368B34", "#6CC456"],
  GENERATIF: ["#3E8F37", "#4FA343", "#62B04C", "#7DBA52", "#4A9A3E"],
  PEMATANGAN: ["#8FAE3E", "#A9B84A", "#C2BE52", "#7E9F3A", "#B5A944"],
  LAYU: ["#9AAE4E", "#B3B65A", "#8C9F45", "#C2B566", "#A7A250"],
} as const;

export interface Rumpun {
  x: number;
  y: number;
  skala: number;
  i: number;
}

/** Dua baris rumpun: belakang (lebih kecil, sedikit pudar) dan depan. */
const BARIS_BELAKANG: Rumpun[] = Array.from({ length: 9 }, (_, i) => ({ x: 140 + i * 65 + (semu(i, 1) - 0.5) * 14, y: 226, skala: 0.85, i }));
const BARIS_DEPAN: Rumpun[] = Array.from({ length: 8 }, (_, i) => ({ x: 118 + i * 80 + (semu(i, 2) - 0.5) * 16, y: 252, skala: 1.1, i: i + 20 }));

/**
 * Satu helai daun padi sebagai bidang meruncing (bukan garis): pangkal selebar `lebar`,
 * melengkung lewat titik kendali, berujung lancip.
 */
function helaiDaun(bx: number, by: number, kx: number, ky: number, ux: number, uy: number, lebar: number) {
  const dx = ux - bx;
  const dy = uy - by;
  const pj = Math.hypot(dx, dy) || 1;
  const nx = (-dy / pj) * lebar;
  const ny = (dx / pj) * lebar;
  return (
    `M${r1(bx - nx)} ${r1(by - ny)} ` +
    `Q${r1(kx - nx * 1.3)} ${r1(ky - ny * 1.3)} ${r1(ux)} ${r1(uy)} ` +
    `Q${r1(kx + nx * 1.3)} ${r1(ky + ny * 1.3)} ${r1(bx + nx)} ${r1(by + ny)} Z`
  );
}

/** Gradasi daun padi (id `ils-daun-<palet>-<0..2>`) untuk dipakai di dalam <defs>. */
export function DefsDaun() {
  return (
    <>
      {/* Gradasi daun: pangkal gelap → ujung terang, tiga variasi per palet */}
      {(Object.keys(WARNA_DAUN) as (keyof typeof WARNA_DAUN)[]).map((kunci) =>
        [0, 1, 2].map((v) => (
          <linearGradient key={`${kunci}-${v}`} id={`ils-daun-${kunci}-${v}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={WARNA_DAUN[kunci][v + 2] ?? WARNA_DAUN[kunci][0]} />
            <stop offset="0.55" stopColor={WARNA_DAUN[kunci][v]} />
            <stop offset="1" stopColor={WARNA_DAUN[kunci][(v + 1) % 5]} />
          </linearGradient>
        )),
      )}
    </>
  );
}

/** Satu rumpun padi (daun + malai sesuai fase). Butuh <DefsDaun /> di dalam <defs> svg yang sama. */
export function gambarRumpun(r: Rumpun, fase: string, layu: boolean, belakang: boolean): ReactNode {
  const tinggi = (fase === "VEGETATIF" ? 118 : 146) * r.skala;
  const kunciPalet = layu ? "LAYU" : fase === "PEMATANGAN" ? "PEMATANGAN" : fase === "GENERATIF" ? "GENERATIF" : "VEGETATIF";
  const palet = WARNA_DAUN[kunciPalet];
  const jumlahDaun = belakang ? 10 : 13;
  const daun: ReactNode[] = [];
  // Daun luar digambar dulu, daun tengah (paling tegak) terakhir agar tampak di depan.
  const urutan = Array.from({ length: jumlahDaun }, (_, k) => k).sort(
    (a, b) => Math.abs(b / (jumlahDaun - 1) - 0.5) - Math.abs(a / (jumlahDaun - 1) - 0.5),
  );
  for (const k of urutan) {
    const t = k / (jumlahDaun - 1);
    const sudut = ((t - 0.5) * 84 + (semu(r.i, k) - 0.5) * 14) * (Math.PI / 180);
    const panjang = tinggi * (0.7 + semu(r.i, k + 40) * 0.34) * (1 - Math.abs(t - 0.5) * 0.3);
    // Daun melengkung keluar; daun layu ujungnya jatuh lebih rendah.
    const jatuh = (layu ? 0.5 : 0.2) * Math.abs(Math.sin(sudut)) * 1.6;
    const bx = r.x + (t - 0.5) * 10 * r.skala;
    const ux = bx + Math.sin(sudut) * panjang * (1.05 + jatuh * 0.35);
    const uy = r.y - Math.cos(sudut) * panjang + panjang * jatuh * 0.55;
    const kx = bx + Math.sin(sudut) * panjang * 0.28;
    const ky = r.y - panjang * 0.7;
    const warna = palet[(k + r.i) % palet.length];
    daun.push(
      <g key={k}>
        <path d={helaiDaun(bx, r.y, kx, ky, ux, uy, (belakang ? 2.4 : 3.1) * r.skala)} fill={`url(#ils-daun-${kunciPalet}-${(k + r.i) % 3})`} />
        <path d={`M${r1(bx)} ${r.y} Q${r1(kx)} ${r1(ky)} ${r1(ux)} ${r1(uy)}`} stroke={warna} strokeOpacity="0.55" strokeWidth="0.7" fill="none" />
      </g>,
    );
  }

  // Malai padi muncul sejak fase generatif; menguning di fase pematangan.
  const malai: ReactNode[] = [];
  if (fase !== "VEGETATIF") {
    const warnaBulir = fase === "PEMATANGAN" ? "#E2B33C" : "#C9C35A";
    for (let m = 0; m < (belakang ? 2 : 3); m++) {
      const arah = m % 2 === 0 ? 1 : -1;
      const geser = (m - 1) * 5;
      const sx = r.x + geser;
      const p0 = { x: sx, y: r.y };
      const p1 = { x: sx + arah * 8, y: r.y - tinggi * 1.12 };
      const p2 = { x: sx + arah * (26 + semu(r.i, m + 70) * 8) * r.skala, y: r.y - tinggi * (fase === "PEMATANGAN" ? 0.7 : 0.82) };
      const titik = (t: number) => ({
        x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t ** 2 * p2.x,
        y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t ** 2 * p2.y,
      });
      const bulir: ReactNode[] = [];
      for (let b = 0; b < 7; b++) {
        const t = 0.62 + b * 0.055;
        const p = titik(t);
        bulir.push(<ellipse key={b} cx={r1(p.x)} cy={r1(p.y)} rx={2.2 * r.skala} ry={3.4 * r.skala} fill={warnaBulir} transform={`rotate(${arah * 35} ${r1(p.x)} ${r1(p.y)})`} />);
      }
      malai.push(
        <g key={`m${m}`}>
          <path d={`M${r1(p0.x)} ${r1(p0.y)} Q${r1(p1.x)} ${r1(p1.y)} ${r1(p2.x)} ${r1(p2.y)}`} stroke="#8BA74A" strokeWidth={1.6} fill="none" />
          {bulir}
        </g>,
      );
    }
  }

  return (
    <g key={`${belakang ? "b" : "d"}${r.i}`} className="anim-goyang" style={{ ["--d" as string]: `${-(semu(r.i, 99) * 4000) | 0}ms` }} opacity={belakang ? 0.82 : 1}>
      {malai}
      {daun}
    </g>
  );
}

/** Data untuk versi pemupukan ilustrasi. */
export interface DataPemupukan {
  /** Posisi pH terhadap batas aman; null bila tanpa data. */
  statusPh: "ASAM" | "NORMAL" | "BASA" | null;
  /** Jenis pupuk yang sedang disarankan; null bila tidak ada saran pupuk. */
  jenisPupuk: JenisPupuk | null;
}

export type JenisPupuk = "KAPUR" | "KCL" | "ZA" | "PUPUK";

/** Warna butiran per jenis: kapur/dolomit putih krem, KCl merah muda, ZA kristal putih-abu, lainnya warna-warni. */
const WARNA_BUTIR: Record<JenisPupuk, readonly string[]> = {
  KAPUR: ["#FFFFFF", "#F1EDE3", "#E7E2D6"],
  KCL: ["#F87171", "#FCA5A5", "#FECACA"],
  ZA: ["#FFFFFF", "#E5E7EB", "#D1D5DB"],
  PUPUK: ["#F9A8D4", "#93C5FD", "#FFFFFF", "#FDE68A"],
};
/** Karung: warna kain, warna pita label, dan tulisan. */
const KARUNG: Record<JenisPupuk, { kain: string; pita: string; teks: string }> = {
  KAPUR: { kain: "#F4F0E6", pita: "#16834A", teks: "KAPUR" },
  KCL: { kain: "#FBE7E7", pita: "#DC2626", teks: "KCl" },
  ZA: { kain: "#EEF1F5", pita: "#2563EB", teks: "ZA" },
  PUPUK: { kain: "#DCEBFA", pita: "#2563EB", teks: "PUPUK" },
};

/** Akar padi di dalam tanah (versi pemupukan): pupuk diserap lewat akar. */
function akarRumpun(r: Rumpun, adaPupuk: boolean): ReactNode {
  const y0 = 262 + Math.sin(((r.x - 64) / 672) * Math.PI) * 8;
  return (
    <g key={`akar${r.i}`}>
      <g stroke="#E9D3AE" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.8">
        {Array.from({ length: 7 }, (_, k) => {
          const arah = (k - 3) * 6 + (semu(r.i, k + 120) - 0.5) * 6;
          const dalam = 26 + semu(r.i, k + 130) * 18;
          return <path key={k} d={`M${r1(r.x)} ${r1(y0)} q${r1(arah * 0.3)} ${r1(dalam * 0.5)} ${r1(arah)} ${r1(dalam)}`} />;
        })}
      </g>
      {adaPupuk &&
        [0, 1, 2].map((k) => (
          <circle
            key={k}
            cx={r1(r.x + (k - 1) * 7)}
            cy={r1(y0 + 14 + k * 7)}
            r="2"
            fill="#A3E635"
            className="anim-kedip"
            style={{ ["--d" as string]: `${(r.i * 170 + k * 300) % 1400}ms` }}
          />
        ))}
    </g>
  );
}

/** Karung pupuk di depan petak, berlabel jenis pupuk. */
function KarungPupuk({ jenis }: { jenis: JenisPupuk }) {
  const { kain, pita, teks } = KARUNG[jenis];
  return (
    <g>
      <ellipse cx="690" cy="334" rx="40" ry="6" fill="#123B28" opacity="0.15" />
      <path d="M656 330 Q650 290 662 262 L668 250 Q690 244 712 250 L718 262 Q730 290 724 330 Q690 338 656 330 Z" fill={kain} stroke="#B8B1A3" strokeWidth="1.2" />
      <path d="M668 250 Q690 238 712 250 Q704 242 690 241 Q676 242 668 250 Z" fill="#CFC7B6" />
      <path d="M672 251 Q690 256 708 251" stroke="#8B7E68" strokeWidth="2" fill="none" />
      <rect x="660" y="284" width="60" height="18" rx="3" fill={pita} />
      <text x="690" y="297" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="system-ui, sans-serif">
        {teks}
      </text>
      {/* Butiran tumpah di depan karung */}
      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx={r1(636 + semu(i, 140) * 40)}
          cy={r1(328 + semu(i, 141) * 6)}
          r={r1(1.6 + semu(i, 142) * 1.4)}
          fill={WARNA_BUTIR[jenis][i % WARNA_BUTIR[jenis].length]}
          stroke="#B8B1A3"
          strokeWidth="0.4"
        />
      ))}
    </g>
  );
}

/**
 * Tangan petani yang menabur pupuk: lengan bersarung baju dari kanan atas, telapak terbuka
 * menghadap bawah dan mengayun (anim-ayun), butiran jatuh dari genggaman sampai ke tanah
 * (anim-tabur-jatuh). Seluruhnya menyusuri petak seperti gembor (anim-sapu): telapak di x 447.
 */
function TanganMenabur({ warna, ramai }: { warna: readonly string[]; ramai: boolean }) {
  const kulit = "#E2A676";
  const garis = "#B9774B";
  return (
    <g className="anim-sapu">
      <g transform="translate(447 104)">
        {/* Butiran jatuh dari telapak ke permukaan petak */}
        {Array.from({ length: ramai ? 14 : 6 }, (_, i) => (
          <circle
            key={i}
            cx={r1(-18 + semu(i, 180) * 30)}
            cy={r1(16 + semu(i, 181) * 10)}
            r={r1(1.8 + semu(i, 182) * 1.4)}
            fill={warna[i % warna.length]}
            stroke="#B8B1A3"
            strokeWidth="0.5"
            className="anim-tabur-jatuh"
            style={{ ["--d" as string]: `${Math.round(semu(i, 183) * 1400)}ms` }}
          />
        ))}
        <g className="anim-ayun">
          {/* Lengan baju & lengan bawah dari kanan atas */}
          <path d="M44 -112 L84 -92 L52 -44 L18 -62 Z" fill="#3B6EA5" />
          <path d="M18 -62 L52 -44 L48 -36 L13 -54 Z" fill="#2F5A88" />
          <path d="M16 -56 L46 -40 L18 -4 L-4 -16 Z" fill={kulit} stroke={garis} strokeWidth="1" strokeLinejoin="round" />
          {/* Telapak terbuka menghadap bawah, jari terbuka melepas butiran */}
          <ellipse cx="2" cy="-4" rx="17" ry="12" transform="rotate(-30 2 -4)" fill={kulit} stroke={garis} strokeWidth="1" />
          <g stroke={kulit} strokeWidth="7" strokeLinecap="round">
            <path d="M-8 4 l-11 13" />
            <path d="M-2 8 l-6 16" />
            <path d="M5 9 l-1 16" />
            <path d="M11 6 l4 13" />
            <path d="M14 -8 l11 7" />
          </g>
          <g stroke={garis} strokeWidth="0.8" fill="none" opacity="0.6">
            <path d="M-8 4 l-11 13" />
            <path d="M-2 8 l-6 16" />
            <path d="M5 9 l-1 16" />
            <path d="M11 6 l4 13" />
          </g>
          {/* Sisa butiran di telapak */}
          {[-6, 0, 6].map((dx, i) => (
            <circle key={i} cx={dx} cy={-2 + Math.abs(dx) / 3} r="2.3" fill={warna[i % warna.length]} stroke="#B8B1A3" strokeWidth="0.5" />
          ))}
        </g>
      </g>
    </g>
  );
}

/**
 * Gembor (penyiram) yang sedang menuang air ke rumpun padi: badan dimiringkan, aliran air dari
 * mulut pancuran beranimasi, tetesan jatuh, dan cipratan di permukaan petak.
 * Digambar dengan air jatuh di sekitar x 447; kelas `anim-sapu` menggesernya bolak-balik sehingga
 * air menyusuri petak dari x ±150 sampai ±610 (lihat globals.css). Tanpa animasi, gembor diam di tengah.
 * `deras` (lahan kering): 4 aliran + tetesan + cipratan. Tidak deras (perawatan rutin): 2 aliran tipis.
 */
function GemborMenyiram({ deras }: { deras: boolean }) {
  const semuaAliran = [
    { ke: { x: 436, y: 214 }, kendali: { x: 470, y: 128 } },
    { ke: { x: 456, y: 220 }, kendali: { x: 482, y: 132 } },
    { ke: { x: 476, y: 218 }, kendali: { x: 494, y: 140 } },
    { ke: { x: 418, y: 222 }, kendali: { x: 458, y: 126 } },
  ];
  const aliran = deras ? semuaAliran : semuaAliran.slice(0, 2);
  return (
    <g>
      <defs>
        <linearGradient id="ils-gembor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4CC08A" />
          <stop offset="1" stopColor="#1E7F52" />
        </linearGradient>
      </defs>

      <g className="anim-sapu">
        {/* Aliran air dari pancuran ke tanaman */}
        <g fill="none" strokeLinecap="round">
          {aliran.map((a, i) => (
            <path
              key={i}
              d={`M484 117 Q${a.kendali.x} ${a.kendali.y} ${a.ke.x} ${a.ke.y}`}
              stroke={i % 2 ? "#93C5FD" : "#60A5FA"}
              strokeWidth={i === 3 ? 1.6 : 2.4}
              strokeDasharray="7 9"
              opacity="0.9"
              className="anim-flow"
              style={{ animationDelay: `${-i * 280}ms` }}
            />
          ))}
        </g>
        <g fill="#3B8FD9" opacity={deras ? 0.85 : 0.5}>
          {[
            { x: 448, y: 160, d: 0 },
            { x: 470, y: 172, d: 450 },
            { x: 432, y: 182, d: 900 },
            { x: 486, y: 186, d: 1250 },
          ]
            .slice(0, deras ? 4 : 2)
            .map((t, i) => (
            <path key={i} d={`M${t.x} ${t.y} c-3 5 -5 8 -5 11 a5 5 0 0 0 10 0 c0 -3 -2 -6 -5 -11 z`} className="anim-jatuh" style={{ ["--d" as string]: `${t.d}ms` }} />
          ))}
        </g>
        {/* Cipratan di permukaan */}
        <g fill="none" stroke="#BFDBFE" strokeWidth="1.4">
          {[
            { x: 436, y: 222, d: 0 },
            { x: 458, y: 228, d: 700 },
            { x: 478, y: 224, d: 1400 },
          ]
            .slice(0, deras ? 3 : 1)
            .map((c, i) => (
            <ellipse key={i} cx={c.x} cy={c.y} rx="9" ry="2.6" className="anim-ping" style={{ ["--d" as string]: `${c.d}ms` }} />
          ))}
        </g>

        {/* Gembor, dimiringkan ke depan agar pancurannya menuang ke bawah-kiri */}
        <g transform="translate(585 98) rotate(-28) scale(1.2)">
          <ellipse cx="0" cy="34" rx="30" ry="4" fill="#123B28" opacity="0.12" />
          {/* Pegangan atas & belakang */}
          <path d="M-22 -20 Q0 -50 28 -20" stroke="#17633F" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M34 -12 Q58 -2 34 20" stroke="#17633F" strokeWidth="6" fill="none" strokeLinecap="round" />
          {/* Pancuran */}
          <path d="M-32 10 L-80 -20 L-75 -27 L-28 -2 Z" fill="#1E7F52" />
          <ellipse cx="-80" cy="-25" rx="6" ry="10" transform="rotate(-32 -80 -25)" fill="#2FA36B" stroke="#17633F" strokeWidth="1.5" />
          {/* Badan */}
          <path d="M-35 -20 H35 V24 Q35 32 27 32 H-27 Q-35 32 -35 24 Z" fill="url(#ils-gembor)" stroke="#17633F" strokeWidth="1.5" />
          <rect x="-35" y="-6" width="70" height="7" fill="#FFFFFF" opacity="0.22" />
          <ellipse cx="0" cy="-20" rx="35" ry="5" fill="#3DB57E" stroke="#17633F" strokeWidth="1.5" />
        </g>
      </g>
    </g>
  );
}

/**
 * Ilustrasi potongan petak sawah untuk halaman Saran. Gambarnya mengikuti data:
 * - Versi penyiraman: gembor selalu menyusuri petak dari ujung ke ujung.
 * - KERING: tanah lebih terang dan retak, daun layu, gembor menyiram deras dan tanah basah mengikutinya.
 * - CUKUP: genangan air tipis di permukaan dengan riak; gembor menyiram tipis (perawatan rutin).
 * - Fase: vegetatif (daun saja), generatif (malai hijau-kuning), pematangan (malai & daun menguning).
 * - Versi pemupukan (`pemupukan` diisi): akar terlihat, tanah diwarnai menurut pH (asam kemerahan,
 *   basa keabuan), karung & taburan pupuk selalu ada: ramai dengan jenis dari saran (kapur/KCl/ZA),
 *   atau jarang dengan karung "PUPUK" bila tidak ada saran.
 */
export function IlustrasiSawah({
  kondisi,
  fase,
  pemupukan,
  className,
}: {
  kondisi: KondisiAir;
  fase: string | null;
  pemupukan?: DataPemupukan;
  className?: string;
}) {
  const f = fase === "GENERATIF" || fase === "PEMATANGAN" ? fase : "VEGETATIF";
  const kering = kondisi === "KERING";
  const pupuk = pemupukan?.jenisPupuk ?? null;
  // Versi pemupukan selalu menampilkan karung & taburan: jenis dari saran, atau pupuk umum (perawatan rutin).
  const karung: JenisPupuk | null = pemupukan ? (pupuk ?? "PUPUK") : null;
  const permukaan = "M62 252 Q400 270 738 252 L704 214 Q400 200 96 214 Z";
  const label =
    `Ilustrasi petak sawah fase ${f.toLowerCase()}, ` +
    (pemupukan
      ? `${pemupukan.statusPh === "ASAM" ? "tanah terlalu asam, " : pemupukan.statusPh === "BASA" ? "tanah terlalu basa, " : ""}` +
        (pupuk ? `perlu ${pupuk === "PUPUK" ? "pupuk" : KARUNG[pupuk].teks.toLowerCase()}` : "tidak perlu pemupukan")
      : kering
        ? "tanah kering dan perlu disiram"
        : kondisi === "CUKUP"
          ? "air cukup"
          : "tanpa data sensor");

  return (
    <svg viewBox="0 50 800 300" className={className} role="img" aria-label={label}>
      <defs>
        <DefsDaun />
        <linearGradient id="ils-tanah-depan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={kering ? "#8A6646" : "#5E4331"} />
          <stop offset="0.55" stopColor={kering ? "#6E4F36" : "#4A3326"} />
          <stop offset="1" stopColor="#36251B" />
        </linearGradient>
        <linearGradient id="ils-air" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7CC4F2" stopOpacity="0.75" />
          <stop offset="1" stopColor="#3B8FD9" stopOpacity="0.55" />
        </linearGradient>
        <clipPath id="ils-permukaan">
          <path d={permukaan} />
        </clipPath>
        <clipPath id="ils-jejak-tabur">
          <rect x="96" y="196" width="514" height="80" className="anim-basahi" />
        </clipPath>
      </defs>

      {/* Bayangan */}
      <ellipse cx="400" cy="334" rx="350" ry="16" fill="#123B28" opacity="0.08" />

      {/* Muka depan tanah: lapisan atas & bawah, tepi bawah berbutir */}
      <path d="M62 252 Q400 270 738 252 L736 316 Q400 336 64 316 Z" fill="url(#ils-tanah-depan)" />
      <path d="M63 292 Q400 310 737 292 L736 316 Q400 336 64 316 Z" fill="#2E1F17" opacity="0.45" />
      {/* Gumpalan tanah menempel di tepi bawah (bukan melayang) */}
      <g fill="#36251B">
        {Array.from({ length: 34 }, (_, i) => {
          const x = 72 + i * 19.6 + semu(i, 5) * 8;
          const u = (x - 64) / 672;
          const y = 316 + 40 * u * (1 - u) - 3 - semu(i, 6) * 3;
          return <circle key={i} cx={r1(x)} cy={r1(y)} r={r1(3.5 + semu(i, 7) * 4)} />;
        })}
      </g>
      <g fill="#C9A27A" opacity="0.35">
        {Array.from({ length: 70 }, (_, i) => {
          const x = 72 + semu(i, 8) * 656;
          const lengkung = Math.sin(((x - 64) / 672) * Math.PI) * 17;
          const y = 262 + lengkung + semu(i, 9) * 48;
          return <circle key={i} cx={r1(x)} cy={r1(y)} r={r1(0.8 + semu(i, 10) * 1.8)} />;
        })}
      </g>

      {/* Versi pemupukan: warna tanah menurut pH, lalu akar padi */}
      {pemupukan?.statusPh === "ASAM" && <path d="M62 252 Q400 270 738 252 L736 316 Q400 336 64 316 Z" fill="#D2552B" opacity="0.28" />}
      {pemupukan?.statusPh === "BASA" && <path d="M62 252 Q400 270 738 252 L736 316 Q400 336 64 316 Z" fill="#7C8FB5" opacity="0.3" />}
      {pemupukan && BARIS_DEPAN.map((r) => akarRumpun(r, pupuk !== null))}

      {/* Permukaan petak */}
      <path d={permukaan} fill={kering ? "#A98361" : "#4B3627"} />
      {kering ? (
        <g clipPath="url(#ils-permukaan)" stroke="#6B4C33" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.8">
          {Array.from({ length: 16 }, (_, i) => {
            const x = 110 + i * 38 + semu(i, 11) * 14;
            const y = 222 + semu(i, 12) * 30;
            return (
              <path
                key={i}
                d={`M${r1(x)} ${r1(y)} l${r1(8 + semu(i, 13) * 8)} ${r1(4 + semu(i, 14) * 5)} l${r1(-4 + semu(i, 15) * 10)} ${r1(6 + semu(i, 16) * 4)} m${r1(-6)} ${r1(-7)} l${r1(-9)} ${r1(3)}`}
              />
            );
          })}
        </g>
      ) : kondisi === "CUKUP" ? (
        <g clipPath="url(#ils-permukaan)">
          <path d={permukaan} fill="url(#ils-air)" />
          <g stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.3" fill="none">
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse key={i} cx={r1(150 + i * 64 + semu(i, 17) * 20)} cy={r1(222 + semu(i, 18) * 26)} rx={r1(14 + semu(i, 19) * 12)} ry="2.6" />
            ))}
          </g>
        </g>
      ) : null}

      {/* Versi penyiraman pada petak kering: tanah ikut basah di belakang gembor yang menyusuri petak */}
      {kering && !pemupukan && (
        <g clipPath="url(#ils-permukaan)">
          {/* Lumpur basah (cokelat gelap) + kilau air tipis; seluruh grup melebar mengikuti gembor */}
          <g className="anim-basahi">
            <rect x="96" y="196" width="514" height="80" fill="#5A3E2B" />
            <rect x="96" y="196" width="514" height="80" fill="url(#ils-air)" opacity="0.22" />
          </g>
        </g>
      )}

      {/* Versi pemupukan: butiran di permukaan. Sebagian sudah ada; sisanya muncul di belakang tangan
          yang menabur (klip melebar seirama gerak tangan, lihat anim-basahi/anim-sapu). */}
      {karung && (
        <g clipPath="url(#ils-permukaan)">
          {Array.from({ length: pupuk ? 45 : 16 }, (_, i) => {
            const x = 96 + semu(i, 150) * 610;
            const y = 206 + semu(i, 151) * 62;
            const w = WARNA_BUTIR[karung];
            return <circle key={i} cx={r1(x)} cy={r1(y)} r={r1(1.4 + semu(i, 152) * 1.3)} fill={w[i % w.length]} opacity="0.95" />;
          })}
          <g clipPath="url(#ils-jejak-tabur)">
            {Array.from({ length: pupuk ? 120 : 34 }, (_, i) => {
              const x = 96 + semu(i, 170) * 514;
              const y = 206 + semu(i, 171) * 62;
              const w = WARNA_BUTIR[karung];
              return <circle key={i} cx={r1(x)} cy={r1(y)} r={r1(1.4 + semu(i, 172) * 1.3)} fill={w[i % w.length]} opacity="0.95" />;
            })}
          </g>
        </g>
      )}

      {/* Rumpun padi */}
      {BARIS_BELAKANG.map((r) => gambarRumpun(r, f, kering, true))}
      {BARIS_DEPAN.map((r) => gambarRumpun(r, f, kering, false))}

      {/* Versi pemupukan: tangan menabur dari ujung ke ujung, karung pupuk di depan petak */}
      {karung && (
        <>
          <TanganMenabur warna={WARNA_BUTIR[karung]} ramai={pupuk !== null} />
          <KarungPupuk jenis={karung} />
        </>
      )}

      {/* Versi penyiraman: gembor selalu menyusuri petak; deras bila lahan kering, tenang bila air cukup */}
      {!pemupukan && <GemborMenyiram deras={kering} />}
    </svg>
  );
}

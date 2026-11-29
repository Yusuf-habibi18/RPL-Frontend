import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { TanamAktif } from "@/lib/data/lahan";
import type { ItemRekomendasi } from "@/lib/data/rekomendasi";
import { cn } from "@/lib/cn";
import { formatTanggal } from "@/lib/format";

const tunda = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

// ─────────────────────────── Ilustrasi beranimasi (dekoratif) ───────────────────────────

function Bibit({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="#2F7D32" strokeWidth="2" strokeLinecap="round" fill="none">
      <path d={`M${x} ${y} v-10`} />
      <path d={`M${x} ${y - 6} q-6 -2 -8 -8`} />
      <path d={`M${x} ${y - 8} q6 -2 8 -8`} />
    </g>
  );
}

function IlustrasiAir() {
  return (
    <svg viewBox="0 0 200 110" className="size-full" aria-hidden>
      <rect width="200" height="110" fill="#DDF3EA" />
      <circle cx="170" cy="22" r="14" fill="#FDE68A" className="anim-glow" />
      <rect y="78" width="200" height="32" fill="#8B6B43" />
      <rect y="74" width="200" height="8" fill="#6FB7CF" opacity="0.7" />
      {[20, 46, 72, 128, 154, 180].map((x) => (
        <Bibit key={x} x={x} y={80} />
      ))}
      {/* kepala penyiram */}
      <path d="M100 82 V56" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
      <rect x="93" y="48" width="14" height="10" rx="3" fill="#334155" />
      {/* semburan air */}
      <g fill="none" stroke="#38BDF8" strokeWidth="1.6" strokeOpacity="0.7" strokeDasharray="3 4" className="anim-flow">
        <path d="M100 50 Q 70 20 38 46" />
        <path d="M100 50 Q 130 20 162 46" />
        <path d="M100 50 Q 84 28 62 52" />
        <path d="M100 50 Q 116 28 138 52" />
      </g>
      {[38, 52, 62, 138, 148, 162].map((x, k) => (
        <path key={x} d={`M${x} 46c1.5 2 2.5 3.2 2.5 4.3a2.5 2.5 0 0 1-5 0c0-1.1 1-2.3 2.5-4.3Z`} fill="#0EA5E9" className="anim-jatuh" style={tunda(k * 260)} />
      ))}
    </svg>
  );
}

function IlustrasiPupuk() {
  return (
    <svg viewBox="0 0 200 110" className="size-full" aria-hidden>
      <rect width="200" height="110" fill="#F1F8D9" />
      <rect y="80" width="200" height="30" fill="#7C5A36" />
      {[24, 52, 150, 176].map((x) => (
        <Bibit key={x} x={x} y={82} />
      ))}
      {/* karung pupuk dimiringkan */}
      <g transform="rotate(-24 100 40)">
        <rect x="78" y="14" width="46" height="52" rx="9" fill="#F5F5F4" stroke="#D6D3D1" strokeWidth="2" />
        <rect x="84" y="30" width="34" height="16" rx="4" fill="#16834A" />
        <text x="101" y="42" fontSize="10" fontWeight="700" textAnchor="middle" fill="#ECFCCB">
          NPK
        </text>
      </g>
      {Array.from({ length: 9 }, (_, k) => (
        <circle
          key={k}
          cx={92 + (k % 3) * 9 + (k > 5 ? 4 : 0)}
          cy={58 + Math.floor(k / 3) * 3}
          r="2.2"
          fill={k % 2 ? "#60A5FA" : "#E5E7EB"}
          stroke="#94A3B8"
          strokeWidth="0.5"
          className="anim-jatuh"
          style={tunda(k * 180)}
        />
      ))}
    </svg>
  );
}

function IlustrasiPanen() {
  return (
    <svg viewBox="0 0 200 110" className="size-full" aria-hidden>
      <rect width="200" height="110" fill="#FEF6D6" />
      <circle cx="160" cy="26" r="16" fill="#FCD34D" className="anim-glow" />
      <rect y="86" width="200" height="24" fill="#A16207" opacity="0.55" />
      {Array.from({ length: 9 }, (_, k) => {
        const x = 18 + k * 21;
        return (
          <g key={k} className="anim-goyang" style={tunda(k * 220)}>
            <path d={`M${x} 92 Q ${x + 2} 60 ${x + 12} 40`} stroke="#A3A635" strokeWidth="2" fill="none" />
            <path d={`M${x} 92 q -8 -14 -12 -22`} stroke="#84A33A" strokeWidth="1.6" fill="none" />
            {Array.from({ length: 5 }, (_, g) => (
              <ellipse key={g} cx={x + 4 + g * 2} cy={58 - g * 4} rx="2.4" ry="4" fill="#EAB308" transform={`rotate(35 ${x + 4 + g * 2} ${58 - g * 4})`} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

// ─────────────────────────── Kartu ───────────────────────────

type StatusTugas = { label: string; kelas: string };
const STATUS = {
  perlu: { label: "Perlu dikerjakan", kelas: "bg-warning text-white" },
  mendesak: { label: "Mendesak", kelas: "bg-danger text-white" },
  aman: { label: "Aman", kelas: "bg-success text-white" },
  tumbuh: { label: "Sedang tumbuh", kelas: "bg-data text-white" },
  siap: { label: "Siap panen", kelas: "bg-[#CA8A04] text-white" },
} satisfies Record<string, StatusTugas>;

function Tugas({
  gambar,
  status,
  judul,
  sub,
  href,
  d,
}: {
  gambar: ReactNode;
  status: StatusTugas;
  judul: string;
  sub: string;
  href: string;
  d: number;
}) {
  return (
    <Link href={href} className="lift anim-rise group block rounded-2xl border border-line bg-white p-2 pb-3" style={tunda(d)}>
      <div className="relative h-28 overflow-hidden rounded-xl">
        {gambar}
        <span className={cn("absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10.5px] font-bold shadow-sm", status.kelas)}>{status.label}</span>
        <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white/85 text-fg opacity-0 transition-opacity group-hover:opacity-100">
          <ArrowUpRight className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-2.5 line-clamp-1 px-1 text-sm font-semibold">{judul}</p>
      <p className="line-clamp-1 px-1 text-xs text-muted">{sub}</p>
    </Link>
  );
}

/** Tiga tugas utama lahan (pengairan, pemupukan, panen) dengan ilustrasi beranimasi. */
export function KartuTugas({
  siram,
  pupuk,
  tanam,
  kelembapanAman,
}: {
  siram?: ItemRekomendasi;
  pupuk?: ItemRekomendasi;
  tanam: TanamAktif | null;
  kelembapanAman: boolean;
}) {
  const siapPanen = tanam ? tanam.hst >= tanam.umurPanenHst - 10 : false;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Tugas
        gambar={<IlustrasiAir />}
        status={siram ? (siram.prioritas === "TINGGI" ? STATUS.mendesak : STATUS.perlu) : STATUS.aman}
        judul={siram ? siram.tindakan : "Pengairan"}
        sub={siram ? `Jadwal: ${siram.jadwalLabel}` : kelembapanAman ? "Kelembapan dalam batas aman" : "Pantau kelembapan tanah"}
        href="/rekomendasi?jenis=SIRAM"
        d={120}
      />
      <Tugas
        gambar={<IlustrasiPupuk />}
        status={pupuk ? STATUS.perlu : STATUS.aman}
        judul={pupuk ? pupuk.tindakan : "Pemupukan"}
        sub={pupuk ? (pupuk.dosis ?? pupuk.jadwalLabel) : "Tidak ada rekomendasi pupuk"}
        href="/rekomendasi?jenis=PUPUK"
        d={220}
      />
      <Tugas
        gambar={<IlustrasiPanen />}
        status={!tanam ? STATUS.aman : siapPanen ? STATUS.siap : STATUS.tumbuh}
        judul={tanam ? `Panen ${tanam.varietas}` : "Belum ada tanaman"}
        sub={tanam?.estimasiPanen ? `±${formatTanggal(tanam.estimasiPanen, "long")} · HST ${tanam.hst}` : "Catat data tanam"}
        href="/tanam-panen"
        d={320}
      />
    </div>
  );
}

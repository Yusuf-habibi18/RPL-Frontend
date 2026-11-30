import { BellRing, CalendarDays, CircleCheck, Clock, LandPlot, ListChecks, MapPin, Activity, Sprout } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { SensorTrendCard } from "@/components/charts/SensorTrendCard";
import { AlertList } from "@/components/dashboard/AlertList";
import { AsistenPrediksi } from "@/components/dashboard/AsistenPrediksi";
import { KartuTanah } from "@/components/dashboard/KartuTanah";
import { KartuTugas } from "@/components/dashboard/KartuTugas";
import { LandSwitcher } from "@/components/dashboard/LandSwitcher";
import { PlantingSummary } from "@/components/dashboard/PlantingSummary";
import { RecommendationCard } from "@/components/dashboard/RecommendationCard";
import { WeatherCard } from "@/components/dashboard/WeatherCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/misc";
import { AngkaBerjalan } from "@/components/viz/AngkaBerjalan";
import { DonutSkor } from "@/components/viz/DonutSkor";
import { PetaLahanDigital } from "@/components/viz/PetaLahanDigital";
import type { PenggunaAktif } from "@/lib/current-user";
import { dataDashboardPetani } from "@/lib/data/dashboard";
import type { TitikRiwayat } from "@/lib/data/sensor";
import { formatHari, formatLuas, formatTanggal, salam } from "@/lib/format";
import type { Ambang } from "@/types";

const tunda = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/** Kartu angka kecil 2×2 (jumlah lahan, varietas, luas, sensor). */
function AngkaMini({
  label,
  nilai,
  desimal = 0,
  satuan,
  ikon,
  d,
}: {
  label: string;
  nilai: number;
  desimal?: number;
  satuan: string;
  ikon: ReactNode;
  d: number;
}) {
  return (
    <div className="panel lift anim-rise relative overflow-hidden rounded-2xl p-4" style={tunda(d)}>
      <div className="pointer-events-none absolute -bottom-8 -right-8 size-20 rounded-full bg-emerald/10 blur-xl" />
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span className="grid size-7 place-items-center rounded-lg bg-soft text-primary [&>svg]:size-3.5">{ikon}</span>
      </div>
      <p className="mt-3 flex items-baseline gap-1.5">
        <AngkaBerjalan nilai={nilai} desimal={desimal} className="text-3xl font-bold tracking-tight" />
        <span className="text-xs font-medium text-muted">{satuan}</span>
      </p>
    </div>
  );
}

/** % titik riwayat (rata-rata per jam, 7 hari) yang berada dalam batas aman satu parameter. */
function persenAman(titik: TitikRiwayat[], ambang: Ambang | undefined, ambil: (t: TitikRiwayat) => number): number | null {
  if (!ambang || titik.length === 0) return null;
  return (titik.filter((t) => ambil(t) >= ambang.min && ambil(t) <= ambang.maks).length / titik.length) * 100;
}

/**
 * Dashboard petani bergaya "smart farm": ringkasan lahan, cuaca, kesehatan tanah, skor performa,
 * tugas, peta lahan digital, asisten prediksi ML, tren sensor, dan peringatan.
 */
export async function PetaniView({ user, lahanId }: { user: PenggunaAktif; lahanId?: string }) {
  const d = await dataDashboardPetani(user, lahanId);
  const l = d.terpilih;

  if (!l) {
    return (
      <Card>
        <EmptyState
          icon={LandPlot}
          title="Belum ada lahan terdaftar"
          description="Minta admin atau ketua kelompok tani mendaftarkan lahan dan sensor Anda agar kondisi lahan bisa dipantau."
        />
      </Card>
    );
  }

  const namaDepan = user.nama.split(" ")[0];
  const rekLahan = d.rekomendasi.filter((r) => r.lahanId === l.id);
  const siram = rekLahan.find((r) => r.jenis === "SIRAM");
  const pupuk = rekLahan.find((r) => r.jenis === "PUPUK");
  const ambang = (p: string) => l.ambang.find((a) => a.parameter === p);
  const titik = d.riwayat?.titik ?? [];
  const bagianSkor = [
    { label: "Kelembapan aman", nilai: persenAman(titik, ambang("KELEMBAPAN_TANAH"), (t) => t.kelembapanTanah), warna: "#16834A" },
    { label: "pH aman", nilai: persenAman(titik, ambang("PH"), (t) => t.ph), warna: "#20B66A" },
    { label: "Suhu aman", nilai: persenAman(titik, ambang("SUHU"), (t) => t.suhu), warna: "#A3E635" },
  ];
  const adaSkor = bagianSkor.filter((b) => b.nilai !== null);
  const skor = adaSkor.length ? Math.round(adaSkor.reduce((s, b) => s + b.nilai!, 0) / adaSkor.length) : null;

  const totalLuas = d.lahan.reduce((n, x) => n + x.luasHa, 0);
  const varietas = new Set(d.lahan.flatMap((x) => (x.tanam ? [x.tanam.varietas] : []))).size;
  const sensorSemua = d.lahan.flatMap((x) => x.sensor);
  const sensorAktif = sensorSemua.filter((s) => s.status === "AKTIF").length;
  const kelembapanAman = !l.pelanggaran.some((p) => p.parameter === "KELEMBAPAN_TANAH");
  const lainAktif = d.lahan.filter((x) => x.id !== l.id && x.tanam);

  return (
    <div className="space-y-5">
      {/* Kepala halaman */}
      <header className="anim-rise flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {salam()}, {namaDepan} · {formatHari(new Date())}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            My <span className="bg-[linear-gradient(90deg,#16834A,#20B66A,#84CC16)] bg-clip-text text-transparent">Lahan</span>
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <MapPin className="size-4 text-primary" aria-hidden />
            <span className="font-semibold text-fg">{l.nama}</span>
            {l.tanam && (
              <span>
                · {l.tanam.komoditas} {l.tanam.varietas}
              </span>
            )}
            <span>· {formatLuas(l.luasHa)}</span>
            {l.jenisTanah && <span className="hidden sm:inline">· tanah {l.jenisTanah}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="glass flex items-center gap-1 rounded-full p-1 text-[13px] sm:text-sm" aria-label="Rekomendasi">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1.5 font-semibold text-white sm:gap-2 sm:px-3.5">
              <CircleCheck className="size-4" aria-hidden />
              Dikerjakan
              <span className="rounded-full bg-white/20 px-2 text-xs num">{d.dikerjakan}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-semibold sm:gap-2 sm:px-3.5">
              <Clock className="size-4 text-warning" aria-hidden />
              Menunggu
              <span className="rounded-full bg-soft px-2 text-xs num">{d.rekomendasi.length}</span>
            </span>
          </div>
          <Link
            href="/rekomendasi"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-sidebar px-4 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgb(18_59_40/0.9)] transition-colors hover:bg-primary"
          >
            <ListChecks className="size-4 text-lime" aria-hidden />
            Lihat rekomendasi
          </Link>
        </div>
      </header>

      {d.lahan.length > 1 && (
        <div className="anim-rise" style={tunda(60)}>
          <LandSwitcher lahan={d.lahan} aktif={l.id} basePath="/dashboard" />
        </div>
      )}

      {/* Bento utama: kiri ringkasan, kanan peta lahan digital */}
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className="grid grid-cols-2 gap-3">
              <AngkaMini label="Jumlah lahan" nilai={d.lahan.length} satuan="petak" ikon={<LandPlot />} d={80} />
              <AngkaMini label="Varietas" nilai={varietas} satuan="jenis" ikon={<Sprout />} d={140} />
              <AngkaMini label="Total luas" nilai={totalLuas} desimal={2} satuan="ha" ikon={<MapPin />} d={200} />
              <AngkaMini label="Sensor terhubung" nilai={sensorAktif} satuan={`dari ${sensorSemua.length}`} ikon={<Activity />} d={260} />
            </div>
            <div className="anim-rise" style={tunda(180)}>
              <WeatherCard cuaca={d.cuaca} />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <KartuTanah lahan={l} className="anim-rise lift" />
            <Card className="anim-rise lift flex flex-col p-5" style={tunda(120)}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold leading-tight">Performa lahan</h2>
                  <p className="text-xs text-muted">Bacaan 7 hari terakhir dalam batas aman</p>
                </div>
              </div>
              <div className="my-auto pt-4">
                <DonutSkor skor={skor} bagian={bagianSkor} />
              </div>
            </Card>
          </div>

          <Card className="anim-rise p-4 sm:p-5" style={tunda(160)}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold leading-tight">Tugas lahan</h2>
                <p className="text-xs text-muted">Pengairan, pemupukan, dan panen di {l.nama}</p>
              </div>
              <Link href="/rekomendasi" className="text-sm font-semibold text-primary hover:underline">
                Semua
              </Link>
            </div>
            <KartuTugas siram={siram} pupuk={pupuk} tanam={l.tanam} kelembapanAman={kelembapanAman} />
          </Card>
        </div>

        <div className="anim-rise min-h-[520px] xl:col-span-5" style={tunda(120)}>
          <PetaLahanDigital
            petak={d.lahan.map((x) => ({
              id: x.id,
              nama: x.nama,
              status: x.status,
              kelembapan: x.bacaan?.kelembapanTanah ?? null,
              href: `/dashboard?lahan=${x.id}`,
            }))}
            aktifId={l.id}
            ambangKelembapan={ambang("KELEMBAPAN_TANAH")}
          />
        </div>
      </div>

      {/* Asisten prediksi + tren sensor */}
      <div className="grid gap-5 xl:grid-cols-12">
        <AsistenPrediksi tanam={l.tanam} luasHa={l.tanam?.luasTanamHa ?? l.luasHa} saran={siram ?? pupuk} className="anim-rise xl:col-span-5" />
        <div className="anim-rise xl:col-span-7" style={tunda(120)}>
          <SensorTrendCard titik={titik} ambang={l.ambang} lahanId={l.id} />
        </div>
      </div>

      {/* Pertumbuhan + peringatan & rekomendasi */}
      <div className="grid gap-5 xl:grid-cols-12">
        <Card className="anim-rise xl:col-span-7">
          <CardHeader
            icon={<Sprout />}
            title="Pertumbuhan & panen"
            description="Tanaman aktif di lahan terpilih"
            action={
              <Link href="/tanam-panen" className="text-sm font-semibold text-primary hover:underline">
                Kelola
              </Link>
            }
          />
          <div className="p-5">
            {l.tanam ? (
              <PlantingSummary tanam={l.tanam} lahan={l.nama} />
            ) : (
              <EmptyState icon={CalendarDays} title="Belum ada tanaman aktif" description="Catat data tanam untuk mendapatkan estimasi panen." />
            )}
            {lainAktif.length > 0 && (
              <ul className="mt-5 divide-y divide-line rounded-xl border border-line">
                {lainAktif.map((x) => (
                  <li key={x.id}>
                    <Link href={`/dashboard?lahan=${x.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-soft/60">
                      <span>
                        <span className="font-semibold">{x.nama}</span>
                        <span className="text-muted"> · HST {x.tanam!.hst}</span>
                      </span>
                      <span className="text-muted">Panen ±{x.tanam!.estimasiPanen ? formatTanggal(x.tanam!.estimasiPanen) : "–"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <div className="space-y-5 xl:col-span-5">
          <Card className="anim-rise" style={tunda(100)}>
            <CardHeader icon={<BellRing />} title="Peringatan dini" description="Semua lahan Anda" />
            <div className="p-5">
              <AlertList peringatan={d.peringatan.slice(0, 4)} />
            </div>
          </Card>
          {d.rekomendasi.length > 0 && (
            <Card className="anim-rise" style={tunda(180)}>
              <CardHeader
                icon={<ListChecks />}
                title="Yang perlu dilakukan"
                description="Tandai setelah dikerjakan"
                action={
                  <Link href="/rekomendasi" className="text-sm font-semibold text-primary hover:underline">
                    Semua
                  </Link>
                }
              />
              <div className="space-y-3 p-5">
                {d.rekomendasi.slice(0, 2).map((r) => (
                  <RecommendationCard key={r.id} rek={r} bisaAksi ringkas />
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

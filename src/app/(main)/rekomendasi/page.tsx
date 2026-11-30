import Link from "next/link";
import { CircleCheck, Droplets, FlaskConical, History, ListTodo, X } from "lucide-react";
import { PanelSaranLahan } from "@/components/dashboard/PanelSaranLahan";
import { RecommendationCard } from "@/components/dashboard/RecommendationCard";
import { RingkasanSaran, saranTeratas } from "@/components/dashboard/RingkasanSaran";
import { Card } from "@/components/ui/Card";
import { EmptyState, InfoNote, PageHeader, SegmenLinks } from "@/components/ui/misc";
import { requireUser } from "@/lib/current-user";
import { ambilRingkasanLahan, lingkupLahan, urutkanMenurutStatus } from "@/lib/data/lahan";
import { ambilRekomendasi, hitungRekomendasi } from "@/lib/data/rekomendasi";
import type { JenisRekomendasi, StatusRekomendasi } from "@/types";

export const metadata = { title: "Rekomendasi" };

const FILTER_STATUS: Record<string, { label: string; status: StatusRekomendasi[] }> = {
  aktif: { label: "Perlu dikerjakan", status: ["MENUNGGU"] },
  selesai: { label: "Sudah dikerjakan", status: ["DIKONFIRMASI"] },
  riwayat: { label: "Diabaikan & kedaluwarsa", status: ["DIABAIKAN", "KEDALUWARSA"] },
};

/** FR-15, FR-16, FR-05: rekomendasi penyiraman & pemupukan dengan konfirmasi tindakan. */
export default async function RekomendasiPage({
  searchParams,
}: {
  searchParams: Promise<{ jenis?: string; status?: string; lahan?: string }>;
}) {
  const user = await requireUser(["PETANI"]);
  const sp = await searchParams;
  const jenis: JenisRekomendasi = sp.jenis === "PUPUK" ? "PUPUK" : "SIRAM";
  const kunciStatus = sp.status && sp.status in FILTER_STATUS ? sp.status : "aktif";
  const lingkup = lingkupLahan(user);

  const [daftar, jumlah, semuaLahan, menunggu] = await Promise.all([
    ambilRekomendasi(lingkup, { jenis, status: FILTER_STATUS[kunciStatus].status }),
    hitungRekomendasi(lingkup),
    ambilRingkasanLahan(lingkup),
    ambilRekomendasi(lingkup, { status: ["MENUNGGU"] }),
  ]);

  // Lahan di panel: pilihan pengguna; bila belum memilih, lahan dengan saran terpenting, lalu lahan paling bermasalah.
  const lahanDipilih = semuaLahan.find((l) => l.id === sp.lahan);
  // Di tab Pemupukan, utamakan lahan dengan saran pupuk (dan sebaliknya di tab Penyiraman).
  const idAtas = (saranTeratas(menunggu.filter((s) => s.jenis === jenis)) ?? saranTeratas(menunggu))?.lahanId;
  const lahanPanel = lahanDipilih ?? semuaLahan.find((l) => l.id === idAtas) ?? urutkanMenurutStatus(semuaLahan)[0];
  const tampil = lahanDipilih ? daftar.filter((r) => r.lahanId === lahanDipilih.id) : daftar;

  const href = (j: string, s: string, lahan = lahanDipilih?.id) => `/rekomendasi?jenis=${j}&status=${s}${lahan ? `&lahan=${lahan}` : ""}`;
  const perluPerhatian = semuaLahan.filter((l) => l.status === "WASPADA" || l.status === "KRITIS").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Pendukung keputusan"
        title="Rekomendasi budidaya"
        description="Saran penyiraman dan pemupukan dari data sensor, prakiraan cuaca, dan pedoman penyuluh. Tandai setelah dikerjakan agar tercatat."
      />

      <div className="panel anim-rise flex flex-col gap-3 rounded-2xl p-2 sm:flex-row sm:items-center sm:justify-between">
        <SegmenLinks
          label="Jenis saran"
          className="w-full sm:w-auto"
          aktif={jenis}
          tabs={[
            { kunci: "SIRAM", label: "Penyiraman", pendek: "Siram", href: href("SIRAM", kunciStatus), jumlah: jumlah.SIRAM.menunggu, ikon: Droplets },
            { kunci: "PUPUK", label: "Pemupukan", pendek: "Pupuk", href: href("PUPUK", kunciStatus), jumlah: jumlah.PUPUK.menunggu, ikon: FlaskConical },
          ]}
        />
        <SegmenLinks
          label="Status saran"
          varian="kecil"
          className="w-full sm:w-auto"
          aktif={kunciStatus}
          tabs={[
            { kunci: "aktif", label: FILTER_STATUS.aktif.label, pendek: "Perlu", href: href(jenis, "aktif"), ikon: ListTodo },
            { kunci: "selesai", label: FILTER_STATUS.selesai.label, pendek: "Selesai", href: href(jenis, "selesai"), ikon: CircleCheck },
            { kunci: "riwayat", label: FILTER_STATUS.riwayat.label, pendek: "Riwayat", href: href(jenis, "riwayat"), ikon: History },
          ]}
        />
      </div>

      {lahanPanel && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <PanelSaranLahan
            lahan={lahanPanel}
            daftarLahan={semuaLahan}
            saran={menunggu}
            mode={jenis}
            hrefLahan={(id) => href(jenis, kunciStatus, id)}
            hrefJenis={(j) => `${href(j, "aktif", lahanPanel.id)}#daftar-saran`}
          />
          <RingkasanSaran namaPetani={user.nama} saran={menunggu} lahanPerluPerhatian={perluPerhatian} totalLahan={semuaLahan.length} />
        </div>
      )}

      <div id="daftar-saran" className="flex scroll-mt-24 flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <h2 className="text-lg font-bold">
          {FILTER_STATUS[kunciStatus].label} · {jenis === "SIRAM" ? "penyiraman" : "pemupukan"}
          <span className="ml-2 text-sm font-medium text-muted">{tampil.length} saran</span>
        </h2>
        {lahanDipilih && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            Lahan <span className="font-semibold text-fg">{lahanDipilih.nama}</span>
            <Link
              href={href(jenis, kunciStatus, "")}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-card px-2.5 py-0.5 text-xs font-medium text-fg hover:border-primary/40"
            >
              <X className="size-3" aria-hidden /> Semua lahan
            </Link>
          </p>
        )}
      </div>

      {tampil.length === 0 ? (
        <Card>
          <EmptyState
            icon={kunciStatus === "aktif" ? CircleCheck : History}
            title={kunciStatus === "aktif" ? `Tidak ada ${jenis === "SIRAM" ? "penyiraman" : "pemupukan"} yang perlu dikerjakan` : "Belum ada riwayat"}
            description={
              kunciStatus === "aktif"
                ? "Kondisi tanah dalam batas aman. Rekomendasi baru akan muncul otomatis saat sensor mendeteksi perubahan."
                : "Rekomendasi yang sudah diproses akan tampil di sini."
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {tampil.map((r) => (
            <RecommendationCard key={r.id} rek={r} bisaAksi />
          ))}
        </div>
      )}

      <InfoNote>
        Rekomendasi dibuat otomatis oleh mesin aturan setiap kali sensor mengirim data (<code className="font-mono text-xs">/api/sensor/ingest</code>).
        Saran yang kondisinya sudah pulih ditandai kedaluwarsa, dan saran yang baru dikerjakan tidak dimunculkan ulang selama 6 jam (siram) atau 7
        hari (pupuk).
      </InfoNote>
    </div>
  );
}

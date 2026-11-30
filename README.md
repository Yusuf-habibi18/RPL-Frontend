# Agri-Analytics: Frontend (versi demo)

Tampilan web **Agri-Analytics**, aplikasi monitoring lahan padi dan rekomendasi budidaya.
Proyek mata kuliah Rekayasa Perangkat Lunak, Kelompok 2.

Repo ini **hanya berisi frontend**. Database, API sensor, mesin aturan, dan layanan prediksi ML
tidak disertakan. Semua halaman membaca **data contoh** (`src/data-contoh/`) yang diekspor dari aplikasi
lengkap, sehingga repo ini bisa langsung dijalankan atau di-deploy tanpa database.

> Data contoh adalah **data sintetis hasil simulasi** (140 lahan padi di Karawang, Indramayu, dan Subang),
> bukan data lahan sungguhan.

## Menjalankan

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev        # buka http://localhost:3000
```

Di halaman login, pilih salah satu akun demo lalu tekan **Masuk** (kata sandi tidak diperiksa).
Semua **43 akun petani** (`petani1@agri.local` … `petani43@agri.local`) bisa dipilih lewat daftar
"Atau pilih akun petani lain".

| Akun | Peran | Yang bisa dilihat |
|---|---|---|
| petani1@agri.local … petani43@agri.local | Petani (mis. petani1 = Ahmad Kurniawan, Subang) | Dashboard lahan, monitoring sensor, saran siram & pupuk, tanam & panen, laporan |
| ketua@agri.local | Ketua Kelompok Tani Sri Makmur 1 | Lahan anggota, jadwal panen kelompok, monitoring, laporan |
| dinas@agri.local | Dinas Pertanian Jawa Barat | Analitik wilayah, prakiraan panen, laporan |
| admin@agri.local | Admin sistem | Pengguna, sensor, ambang batas, aturan rekomendasi |

## Halaman

- **Dashboard**: isi berbeda per peran (petani, ketua, dinas, admin).
- **Monitoring**: kondisi tanah terkini dan grafik riwayat sensor 24 jam / 7 hari / 30 hari.
- **Saran**: ilustrasi petak sawah yang mengikuti kondisi lahan (tanah kering, genangan air, pH),
  animasi menyiram dan menabur pupuk, ringkasan saran, dan daftar rekomendasi.
- **Tanam & Panen**: ilustrasi perjalanan menuju panen, prediksi tanggal dan hasil panen, riwayat musim.
- **Kelompok Tani** (ketua), **Laporan**, dan **Administrasi** (admin).

Di ponsel dipakai tata letak **desktop ringkas**: sidebar ikon, topbar, kartu, dan ilustrasi sama dengan
desktop dengan tulisan berukuran normal; hanya bagian yang di desktop berdampingan yang disusun atas-bawah.

## Perbedaan dengan aplikasi lengkap

| Bagian | Aplikasi lengkap | Repo ini |
|---|---|---|
| Data | PostgreSQL (Prisma) | JSON data contoh di `src/data-contoh/` |
| Login | Email & kata sandi (bcrypt, sesi JWT) | Pilih akun demo, cookie berisi nama akun saja |
| Tombol aksi (konfirmasi saran, catat tanam, admin) | Menyimpan ke database | Menampilkan pesan "mode demo", tidak menyimpan |
| Data sensor | Masuk terus lewat `POST /api/sensor/ingest` | Tetap, sesuai saat data contoh diekspor |
| Prediksi panen | Layanan ML (FastAPI) dipanggil saat diminta | Hasil prediksi yang tersimpan di data contoh |
| Filter laporan | Query database | Disaring dari data contoh 180 hari terakhir |

## Teknologi

Next.js 15 (App Router, Server Components) · TypeScript · Tailwind CSS 4 · Recharts · lucide-react.

## Struktur

```
src/
  app/              halaman (login, dashboard, monitoring, rekomendasi, tanam-panen, kelompok, laporan, admin)
  components/       layout, kartu dashboard, ilustrasi & visual (viz/), grafik, komponen UI
  data-contoh/      data contoh per akun demo (modul .ts berisi JSON) + riwayat sensor
  lib/demo.ts       pemuat data contoh & akun demo
  lib/data/         fungsi data (versi demo: membaca data contoh)
  lib/actions/      aksi form (versi demo: tidak menyimpan)
  lib/rules/        aturan peringatan & rekomendasi (fungsi murni, dipakai tampilan)
  middleware.ts     wajib pilih akun demo & hak akses per peran
```

## Deploy ke Vercel

Import repo ini di [vercel.com](https://vercel.com) → **Add New → Project**, lalu **Deploy**.
Tidak perlu environment variable apa pun.

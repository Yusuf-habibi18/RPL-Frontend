"use server";

import { sukses, type HasilAksi } from "@/lib/actions/hasil";
import { PESAN_DEMO } from "@/lib/demo";

// Versi demo: semua aksi administrasi hanya menampilkan pesan, tidak mengubah data.

export async function simpanPengguna(_fd: FormData): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}
export async function ubahStatusPengguna(_id: string, _aktif: boolean): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}
export async function daftarkanSensor(_fd: FormData): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}
export async function ubahStatusSensor(_id: string, _nonaktif: boolean): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}
export async function simpanAmbang(_fd: FormData): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}
export async function simpanAturan(_fd: FormData): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}
export async function ubahStatusAturan(_id: string, _aktif: boolean): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}
export async function hapusAturan(_id: string): Promise<HasilAksi> {
  return sukses(PESAN_DEMO);
}

"use client";

import type { ReactNode } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { ToastProvider } from "@/components/ui/Toast";
import type { Peran } from "@/types";

export interface PenggunaShell {
  nama: string;
  email: string;
  peran: Peran;
  /** Kelompok / wilayah, ditampilkan di bawah nama. */
  konteks: string | null;
}

export interface PeringatanShell {
  id: string;
  parameter: string;
  tingkat: "WASPADA" | "BAHAYA";
  pesan: string;
  lahanId: string;
  lahan: string;
  waktuLabel: string;
}

/** Kerangka dashboard: sidebar ikon (semua ukuran layar, ramping di HP), topbar, konten. */
export function DashboardShell({
  user,
  peringatan,
  jumlahPeringatan,
  tanggal,
  children,
}: {
  user: PenggunaShell;
  peringatan: PeringatanShell[];
  jumlahPeringatan: number;
  tanggal: string;
  children: ReactNode;
}) {
  return (
    <ToastProvider>
      <a
        href="#konten"
        className="sr-only z-[70] rounded-lg bg-primary px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lewati ke konten
      </a>
      <Sidebar user={user} />
      <div className="relative pl-[68px] lg:pl-25">
        <Topbar
          user={user}
          peringatan={peringatan}
          jumlahPeringatan={jumlahPeringatan}
          tanggal={tanggal}
          onMenu={() => {}}
        />
        <main id="konten" className="relative mx-auto w-full max-w-[1400px] px-3 pb-10 pt-5 sm:px-6 lg:px-8 lg:pt-6">
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}

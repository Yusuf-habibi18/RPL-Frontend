"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const formatter = (desimal: number) =>
  new Intl.NumberFormat("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });

/**
 * Angka yang menghitung naik dari 0 saat pertama tampil. Server merender nilai akhir (tetap benar
 * tanpa JavaScript), dan animasi dilewati bila pengguna memilih "kurangi gerakan".
 */
export function AngkaBerjalan({
  nilai,
  desimal = 0,
  durasi = 1200,
  className,
}: {
  nilai: number;
  desimal?: number;
  durasi?: number;
  className?: string;
}) {
  const [tampil, setTampil] = useState(nilai);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTampil(nilai);
      return;
    }
    let raf = 0;
    const mulai = performance.now();
    const langkah = (t: number) => {
      const p = Math.min(1, (t - mulai) / durasi);
      setTampil(nilai * (1 - Math.pow(1 - p, 3))); // ease-out cubic
      if (p < 1) raf = requestAnimationFrame(langkah);
    };
    raf = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(raf);
  }, [nilai, durasi]);

  return <span className={cn("num", className)}>{formatter(desimal).format(tampil)}</span>;
}

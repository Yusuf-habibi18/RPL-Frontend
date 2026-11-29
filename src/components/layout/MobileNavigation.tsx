"use client";

import { LayoutGrid, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { PenggunaShell } from "@/components/layout/DashboardShell";
import { aktifPada, menuUntuk } from "@/components/layout/nav";
import { SidebarContent } from "@/components/layout/Sidebar";
import { cn } from "@/lib/cn";

/**
 * Navigasi bawah untuk ponsel/tablet, bergaya sama dengan sidebar desktop (bilah kaca, menu aktif
 * berupa kotak hijau tua berikon lime). Semua menu tampil bila ≤ 5; selebihnya 4 menu + "Menu".
 * Laci menu lengkap (profil & keluar) dibuka dari tombol "Menu" atau tombol ☰ di topbar.
 */
export function MobileNavigation({
  user,
  drawerOpen,
  setDrawerOpen,
}: {
  user: PenggunaShell;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
}) {
  const pathname = usePathname();
  const menu = menuUntuk(user.peran);
  const semuaMuat = menu.length <= 5;
  const utama = semuaMuat ? menu : menu.slice(0, 4);

  useEffect(() => {
    if (!drawerOpen) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [drawerOpen, setDrawerOpen]);

  return (
    <>
      <nav
        aria-label="Navigasi cepat"
        className="glass fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 rounded-[28px] px-1.5 py-1.5 lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg">
          {utama.map(({ href, label, ringkas, ikon: Ikon }) => {
            const on = aktifPada(pathname, href);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  title={label}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-2xl py-1 text-[10.5px] font-semibold",
                    on ? "text-fg" : "text-muted",
                  )}
                >
                  <span
                    className={cn(
                      "relative grid size-11 place-items-center rounded-2xl transition-all duration-300",
                      on && "bg-sidebar text-lime shadow-[0_10px_22px_-10px_rgb(18_59_40/0.9)]",
                    )}
                  >
                    {on && <span className="anim-glow absolute inset-0 rounded-2xl ring-1 ring-lime/50" aria-hidden />}
                    <Ikon className="relative size-5" aria-hidden />
                  </span>
                  <span className="leading-none">{ringkas}</span>
                </Link>
              </li>
            );
          })}
          {!semuaMuat && (
            <li className="flex-1">
              <button
                onClick={() => setDrawerOpen(true)}
                className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl py-1 text-[10.5px] font-semibold text-muted"
                aria-label="Buka semua menu"
              >
                <span className="grid size-11 place-items-center rounded-2xl">
                  <LayoutGrid className="size-5" aria-hidden />
                </span>
                <span className="leading-none">Menu</span>
              </button>
            </li>
          )}
        </ul>
      </nav>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="anim-in absolute inset-0 bg-[#0c2418]/45 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label="Menu" className="anim-in absolute inset-y-0 left-0 w-[min(84vw,300px)] border-r border-line bg-sidebar">
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-5 z-10 grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
              aria-label="Tutup menu"
            >
              <X className="size-5" />
            </button>
            <SidebarContent user={user} onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { 
  ClipboardList, 
  BookOpen, 
  DollarSign, 
  Users, 
  Bike, 
  LogOut, 
  LayoutDashboard,
  Settings,
  UserSquare2,
  MoreHorizontal,
  History,
  X
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem("admin_session");
    router.push("/admin");
  };

  const navItems = [
    { name: "Visão Geral", path: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Pedidos", path: "/admin/dashboard/pedidos", icon: ClipboardList },
{ name: "Histórico", path: "/admin/dashboard/historico", icon: History },
    { name: "Cardápio", path: "/admin/dashboard/cardapio", icon: BookOpen },
    { name: "Clientes", path: "/admin/dashboard/clientes", icon: Users },
    { name: "Equipe", path: "/admin/dashboard/funcionarios", icon: UserSquare2 },
    { name: "Financeiro", path: "/admin/dashboard/financeiro", icon: DollarSign },
    { name: "Entregadores", path: "/admin/dashboard/entregadores", icon: Bike },
    { name: "Configurações", path: "/admin/dashboard/configuracoes", icon: Settings },
  ];
  const mobileNavItems = navItems.filter((item) => [
    "/admin/dashboard",
    "/admin/dashboard/pedidos",
    "/admin/dashboard/cardapio",
    "/admin/dashboard/historico",
  ].includes(item.path));
  const moreItems = navItems.filter((item) => !mobileNavItems.includes(item));
  const moreActive = moreItems.some((item) => item.path === pathname);

  return (
    <>
    <aside className="hidden md:flex w-64 bg-[#1c1410] text-[#f6f0e4] flex-col h-full shrink-0 print:hidden">
      <Link href="/admin/dashboard" className="flex items-center gap-3 px-5 pt-6 pb-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/images/logo-820.png" alt="" className="h-11 w-auto object-contain" />
        <span>
          <span className="block text-[22px] leading-none font-semibold" style={{ fontFamily: "var(--font-display), Georgia, serif", fontVariantNumeric: "lining-nums", letterSpacing: "0.04em" }}>CHOPERIA 820</span>
          <span className="mt-1 block text-xs tracking-[0.14em] uppercase text-[#a8998a]">Painel</span>
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1" aria-label="Painel">
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link
              key={item.path}
              href={item.path}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-4 min-h-11 text-[15px] transition-colors duration-200 ${
                isActive ? "bg-[#e3a52b] text-[#1c1410] font-semibold" : "text-[#c9bcab] hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <item.icon size={19} strokeWidth={isActive ? 2.4 : 1.9} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-xl px-4 min-h-11 w-full text-left text-[15px] text-[#c9bcab] hover:bg-[#b23a2b]/20 hover:text-[#ffab9e] transition-colors"
        >
          <LogOut size={19} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
    {moreOpen && (
      <div className="fixed inset-0 z-[60] md:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Mais seções">
        <button className="absolute inset-0 bg-[#1c1410]/60 backdrop-blur-sm" aria-label="Fechar" onClick={() => setMoreOpen(false)} />
        <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-4 pb-[max(env(safe-area-inset-bottom),1rem)] shadow-2xl">
          <div className="mb-3 flex items-center justify-between px-2">
            <h2 className="text-2xl font-medium text-[#1c1410]">Mais seções</h2>
            <button onClick={() => setMoreOpen(false)} aria-label="Fechar" className="grid h-11 w-11 place-items-center rounded-full bg-[#f3ece0] text-[#1c1410]"><X size={20} /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {moreItems.map((item) => (
              <Link key={item.path} href={item.path} onClick={() => setMoreOpen(false)} className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold ${pathname === item.path ? "bg-[#e3a52b] text-[#1c1410]" : "bg-[#fbf8f2] text-[#1c1410]"}`}>
                <item.icon size={19} /> {item.name}
              </Link>
            ))}
            <button onClick={handleLogout} className="flex min-h-14 items-center gap-3 rounded-2xl bg-[#fbf8f2] px-4 text-left text-[15px] font-semibold text-[#b23a2b]"><LogOut size={19} /> Sair</button>
          </div>
        </div>
      </div>
    )}
    <nav aria-label="Painel" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-[#e6dccb] bg-white px-1 pb-[max(env(safe-area-inset-bottom),0.25rem)] pt-1 shadow-[0_-8px_24px_rgba(28,20,16,0.08)] md:hidden print:hidden">
      {mobileNavItems.map((item) => {
        const isActive = pathname === item.path;
        return (
          <Link
            key={item.path}
            href={item.path}
            aria-current={isActive ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors ${
              isActive ? "bg-[#fbefd6] text-[#1c1410]" : "text-[#8a7c70]"
            }`}
          >
            <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
            <span className="truncate">{item.name === "Visão Geral" ? "Início" : item.name}</span>
          </Link>
        );
      })}
      <button onClick={() => setMoreOpen(true)} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold ${moreActive ? "bg-[#fbefd6] text-[#1c1410]" : "text-[#8a7c70]"}`}>
        <MoreHorizontal size={20} />
        <span>Mais</span>
      </button>
    </nav>
    </>
  );
}

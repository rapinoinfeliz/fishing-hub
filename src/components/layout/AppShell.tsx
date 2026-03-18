"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Fish,
  Gavel,
  Home,
  MapPinned,
  Backpack,
  CloudSun,
} from "lucide-react";
import { PropsWithChildren } from "react";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Visão geral", icon: Home },
  { href: "/mapa", label: "Mapa de pesca", icon: MapPinned },
  { href: "/equipamentos", label: "Equipamentos", icon: Backpack },
  { href: "/especies", label: "FishDex", icon: Fish },
  { href: "/legislacao", label: "Legislação", icon: Gavel },
  { href: "/previsao", label: "Previsão", icon: CloudSun },
];

function pageTitle(pathname: string) {
  const match = NAV_ITEMS.find((item) => item.href === pathname);
  return match?.label ?? "Fishnet Hub";
}

export function AppShell({ children }: PropsWithChildren) {
  const pathname = usePathname();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-title">
            <Compass size={16} /> Fishnet Hub
          </div>
          <p className="brand-subtitle">Florianópolis: pesca, dados e tomada de decisão</p>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} className={`nav-link ${active ? "active" : ""}`}>
                <Icon size={16} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <p>Projeto inicial do hub de pesca de Floripa.</p>
        </div>
      </aside>

      <main className="app-main">
        <header className="page-header">
          <div>
            <h1>{pageTitle(pathname)}</h1>
            <p>Dados colaborativos de capturas, espécies, clima e regras.</p>
          </div>
          <span className="page-header-time">{new Date().toLocaleString("pt-BR")}</span>
        </header>

        <section className="page-content">{children}</section>
      </main>
    </div>
  );
}

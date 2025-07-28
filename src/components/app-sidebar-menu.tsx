
"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
    LayoutDashboard,
    ShieldCheck,
    BarChart,
    Book,
    Sparkles,
    Siren,
    PackageCheck,
    Target,
    BrainCircuit,
    Bug,
    DatabaseZap,
} from "lucide-react";

import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

const menuItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/vulnerabilities", label: "Vulnerabilities", icon: ShieldCheck },
  // { href: "/weaknesses", label: "Weakness Analysis", icon: Siren },
  // { href: "/supply-chain", label: "Supply Chain", icon: PackageCheck },
  // { href: "/threat-focus", label: "Threat Focus", icon: Target },
  // { href: "/predictive-analysis", label: "Predictive Analysis", icon: BrainCircuit },
  { href: "/reports", label: "Reports", icon: BarChart },
  { href: "/ai-reporter", label: "AI Reporter", icon: Sparkles },
  // { href: "/products", label: "Affected Products", icon: Bug },
  { href: "/docs", label: "Documentation", icon: Book },
  // { href: "/admin/sync", label: "Sync Center", icon: DatabaseZap },
];

export function AppSidebarMenu() {
  const pathname = usePathname();

  return (
    <SidebarMenu>
      {menuItems.map(({ href, label, icon: Icon }) => (
        <SidebarMenuItem key={href}>
          <Link href={href}>
            <SidebarMenuButton
              isActive={pathname.startsWith(href)}
              tooltip={label}
            >
                <Icon />
                <span>{label}</span>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

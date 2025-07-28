"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
    LayoutDashboard,
    ShieldCheck,
    BarChart,
    Bug,
    Book,
    Sparkles,
} from "lucide-react";

import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

const menuItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/vulnerabilities", label: "Vulnerabilities", icon: ShieldCheck },
  { href: "/reports", label: "Reports", icon: BarChart },
  { href: "/ai-reporter", label: "AI Reporter", icon: Sparkles },
  { href: "/products", label: "Affected Products", icon: Bug },
  { href: "/docs", label: "Documentation", icon: Book },
];

export function AppSidebarMenu() {
  const pathname = usePathname();

  return (
    <SidebarMenu>
      {menuItems.map(({ href, label, icon: Icon }) => (
        <SidebarMenuItem key={href}>
          <Link href={href}>
            <SidebarMenuButton
              isActive={pathname === href}
              tooltip={label}
              asChild
            >
              <div>
                <Icon />
                <span>{label}</span>
              </div>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

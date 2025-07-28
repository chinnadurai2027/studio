"use client"

import * as React from "react"
import {
    AlertCircle,
    Book,
    Bug,
    LayoutDashboard,
    ShieldCheck,
    BarChart,
} from "lucide-react"
import {
    SidebarProvider,
    Sidebar,
    SidebarHeader,
    SidebarContent,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    SidebarFooter,
    SidebarTrigger,
    SidebarInset,
} from "@/components/ui/sidebar"
import { VulnSightLogo } from "@/components/icons"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { DashboardContent } from "./dashboard-content"

export default function DashboardPage() {
    return (
        <SidebarProvider>
            <div className="flex min-h-screen">
                <Sidebar>
                    <SidebarHeader>
                        <div className="flex items-center gap-2">
                            <VulnSightLogo className="w-8 h-8 text-primary" />
                            <h1 className="text-xl font-semibold font-headline text-primary">
                                VulnSight
                            </h1>
                        </div>
                    </SidebarHeader>
                    <SidebarContent>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton isActive>
                                    <LayoutDashboard />
                                    <span>Dashboard</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             <SidebarMenuItem>
                                <SidebarMenuButton>
                                    <ShieldCheck />
                                    <span>Vulnerabilities</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             <SidebarMenuItem>
                                <SidebarMenuButton>
                                    <BarChart />
                                    <span>Reports</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             <SidebarMenuItem>
                                <SidebarMenuButton>
                                    <Bug />
                                    <span>Affected Products</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarContent>
                    <SidebarFooter>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton>
                                    <Book />
                                    <span>Documentation</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarFooter>
                </Sidebar>
                <SidebarInset className="flex flex-col">
                    <header className="sticky top-0 z-10 flex items-center justify-between h-14 px-4 border-b bg-background/80 backdrop-blur-sm">
                        <div className="flex items-center gap-2">
                             <SidebarTrigger className="md:hidden" />
                            <h2 className="text-lg font-semibold font-headline">
                                Dashboard Overview
                            </h2>
                        </div>
                       
                        <ThemeToggle />
                    </header>
                    <main className="flex-1 p-4 overflow-auto md:p-6">
                        <DashboardContent />
                    </main>
                </SidebarInset>
            </div>
        </SidebarProvider>
    )
}

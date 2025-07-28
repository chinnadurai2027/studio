
"use client";

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { VulnSightLogo } from '@/components/icons';
import { ThemeToggle } from '@/components/theme-toggle';
import { AppSidebarMenu } from '@/components/app-sidebar-menu';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { usePathname } from 'next/navigation';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }
  
  if (!user && pathname !== '/login' && pathname !== '/signup') {
    return null; // The AuthProvider will handle the redirect
  }
  
  if (!user) {
    return <>{children}</>
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen">
        <Sidebar>
          <SidebarHeader>
            <div className="flex items-center gap-2">
              <VulnSightLogo className="w-8 h-8 text-primary" />
              <h1 className="text-xl font-semibold font-headline text-primary">
                VulnLens
              </h1>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <AppSidebarMenu />
          </SidebarContent>
          <SidebarFooter>
            <Button variant="ghost" onClick={signOut} className="w-full justify-start">
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="flex flex-col">
          <header className="sticky top-0 z-10 flex items-center justify-between h-14 px-4 border-b bg-background/80 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="md:hidden" />
              <h2 className="text-lg font-semibold font-headline">
                {/* This could be dynamic based on the page */}
              </h2>
            </div>
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto bg-gray-50/40 dark:bg-transparent">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

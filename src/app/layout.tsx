import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/toaster';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { CyberSentryLogo } from '@/components/icons';
import { AppSidebarMenu } from '@/components/app-sidebar-menu';
import { ThemeToggle } from '@/components/theme-toggle';


export const metadata: Metadata = {
  title: 'CyberSentry - CVE Intelligence Platform',
  description:
    'Visualize and analyze CVEs with a rich UI and deep functionality.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${GeistSans.variable} font-sans antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <SidebarProvider>
            <div className="flex min-h-screen">
              <Sidebar>
                <SidebarHeader>
                  <div className="flex items-center gap-2">
                    <CyberSentryLogo className="w-8 h-8 text-primary" />
                    <h1 className="text-xl font-semibold font-headline text-primary">
                      CyberSentry
                    </h1>
                  </div>
                </SidebarHeader>
                <SidebarContent>
                  <AppSidebarMenu />
                </SidebarContent>
                <SidebarFooter>
                </SidebarFooter>
              </Sidebar>
              <SidebarInset className="flex flex-col">
                <header className="sticky top-0 z-10 flex items-center justify-between h-14 px-4 border-b bg-background/80 backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    <SidebarTrigger className="md:hidden" />
                  </div>
                  <ThemeToggle />
                </header>
                <main className="flex-1 overflow-auto bg-gray-50/40 dark:bg-transparent">
                  {children}
                </main>
              </SidebarInset>
            </div>
          </SidebarProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

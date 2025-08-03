
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { VulnLensLogo } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";

export function MainNav() {
    const pathname = usePathname();

    // Don't show the nav on the homepage
    if (pathname === '/') {
        return null;
    }

    return (
        <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-14 items-center">
                <div className="mr-4 flex">
                    <Link href="/" className="flex items-center space-x-2">
                        <VulnLensLogo className="w-6 h-6 text-primary" />
                        <span className="font-bold font-headline text-foreground">VulnLens</span>
                    </Link>
                </div>
                <div className="flex flex-1 items-center justify-end space-x-2">
                     <Button variant="ghost" size="icon" asChild>
                        <Link href="/">
                            <Home className="h-4 w-4" />
                            <span className="sr-only">Home</span>
                        </Link>
                    </Button>
                    <ThemeToggle />
                </div>
            </div>
        </header>
    );
}

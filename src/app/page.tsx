
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    LayoutDashboard,
    ShieldCheck,
    Siren,
    Package,
    PackageCheck,
    Target,
    BrainCircuit,
    Sparkles,
    BookOpen,
    ArrowRight
} from 'lucide-react';
import { VulnLensLogo } from '@/components/icons';


const features = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, description: "Get a high-level overview of the current threat landscape." },
  { href: "/vulnerabilities", label: "Vulnerabilities", icon: ShieldCheck, description: "A real-time, searchable feed of the latest CVEs." },
  { href: "/weaknesses", label: "Weakness Analysis", icon: Siren, description: "Analyze systemic weaknesses by CWE." },
  { href: "/products", label: "Affected Products", icon: Package, description: "Track vulnerabilities for specific software products." },
  { href: "/supply-chain", label: "Supply Chain", icon: PackageCheck, description: "Analyze your package.json for dependency risks." },
  { href: "/threat-focus", label: "Threat Focus", icon: Target, description: "Prioritize threats based on your technology stack." },
  { href: "/predictive-analysis", label: "Predictive Analysis", icon: BrainCircuit, description: "Forecast future trends with AI-powered analysis." },
  { href: "/ai-reporter", label: "AI Reporter", icon: Sparkles, description: "Generate concise summary reports for any date range." },
];

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4 md:p-6 animate-fade-in">
      <div className="text-center mb-12 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
        <div className="inline-block p-4 mb-4 bg-primary/10 rounded-full">
            <VulnLensLogo className="w-16 h-16 text-primary" />
        </div>
        <h1 className="text-5xl font-bold font-headline tracking-tighter text-foreground">Welcome to VulnLens</h1>
        <p className="text-lg text-muted-foreground mt-2 max-w-2xl mx-auto">
          Your command center for CVE intelligence. Explore real-time data, run AI-powered analyses, and gain actionable insights into the threat landscape.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl w-full">
        {features.map(({ href, label, icon: Icon, description }, index) => (
          <Card 
            key={href} 
            className="flex flex-col bg-card/80 hover:bg-card hover:border-primary/50 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 animate-fade-in-up"
            style={{ animationDelay: `${200 + index * 100}ms` }}
          >
            <CardHeader className="flex-row items-center gap-4 space-y-0">
                <div className="p-3 bg-primary/10 rounded-lg">
                    <Icon className="w-6 h-6 text-primary" />
                </div>
                <CardTitle className="font-headline text-xl text-card-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow">
              <CardDescription>{description}</CardDescription>
            </CardContent>
            <CardFooter>
              <Button asChild className="w-full" variant="secondary">
                <Link href={href}>
                  Open <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
       <div className="mt-12 text-center animate-fade-in-up" style={{ animationDelay: '1200ms' }}>
            <Button variant="link" asChild>
                <Link href="/docs">Read the Documentation</Link>
            </Button>
        </div>
    </div>
  );
}

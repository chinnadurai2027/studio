
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { BookOpen } from 'lucide-react';

export default function DocumentationPage() {
  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <BookOpen className="w-8 h-8 text-primary" />
          Documentation
        </h1>
        <p className="text-muted-foreground">
          Your guide to understanding and utilizing the VulnLens platform.
        </p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Welcome to VulnLens</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground">
          <p>
            VulnLens is a powerful CVE (Common Vulnerabilities and Exposures) intelligence platform designed to help you visualize, analyze, and manage security vulnerabilities effectively.
          </p>
          <p>
            This application leverages real-time data from the National Vulnerability Database (NVD) and powerful generative AI to provide deep, actionable insights into the security landscape.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Core Features</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-semibold text-foreground">Dashboard</h3>
            <p className="text-muted-foreground">Your command center for a high-level overview of the latest CVEs, critical vulnerabilities, and key trends.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Vulnerability Feed</h3>
            <p className="text-muted-foreground">A comprehensive, real-time, and searchable feed of all vulnerabilities. Click on any CVE to see detailed information and run AI analyses.</p>
          </div>
           <div>
            <h3 className="font-semibold text-foreground">Weakness Analysis</h3>
            <p className="text-muted-foreground">Aggregate vulnerabilities by their root cause (CWE) to identify systemic weaknesses and trends in your environment or the industry at large.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">AI-Powered Analysis Tools</h3>
            <p className="text-muted-foreground">VulnLens includes a suite of AI tools to go beyond the data, including a Report Generator, Supply Chain Analyzer, Threat Focus, and Predictive Analysis to help you stay ahead of threats.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Affected Products</h3>
            <p className="text-muted-foreground">View a list of all products that have associated CVEs in the database, helping you track risk for specific software.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

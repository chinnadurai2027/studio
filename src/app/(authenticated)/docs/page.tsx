
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function DocumentationPage() {
  return (
    <div className="p-4 md:p-6 grid gap-6">
      <h1 className="text-3xl font-bold tracking-tight font-headline">Documentation</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>Welcome to VulnLens</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground">
          <p>
            VulnLens is a powerful CVE (Common Vulnerabilities and Exposures) intelligence platform designed to help you visualize, analyze, and manage security vulnerabilities effectively.
          </p>
          <p>
            This application provides a centralized dashboard to monitor the latest threats, tools to generate detailed reports, and insights into products affected by vulnerabilities.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Features</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-foreground">Dashboard</h3>
            <p className="text-muted-foreground">Get a quick overview of the latest CVEs, critical vulnerabilities, and other key statistics.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Vulnerabilities</h3>
            <p className="text-muted-foreground">A comprehensive and searchable feed of all vulnerabilities. Click on any CVE to see detailed information.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Reports</h3>
            <p className="text-muted-foreground">Generate and download PDF reports for vulnerabilities within a specified date range.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">AI Reporter</h3>
            <p className="text-muted-foreground">Leverage generative AI to create insightful summaries and analyses of vulnerability data, helping you understand trends and prioritize fixes.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Affected Products</h3>
            <p className="text-muted-foreground">View a list of all products that have associated CVEs in the database, helping you track risk for specific software.</p>
          </div>
           <div>
            <h3 className="font-semibold text-foreground">Authentication</h3>
            <p className="text-muted-foreground">User authentication is handled via Firebase, securing the application and ensuring that only authorized users can access the dashboard.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

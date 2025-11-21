
import { CveTable } from "@/components/dashboard/cve-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { CVE } from "@/types/cve";


async function getCves() {
    try {
        const res = await fetch('http://localhost:3000/api/nvd?resultsPerPage=1000', { next: { revalidate: 3600 } });

        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`Failed to fetch vulnerability data: ${res.status} ${errorText}`);
        }
        
        const data = await res.json();
        return { cves: data.cves as CVE[], error: null };

    } catch (err) {
        const message = err instanceof Error ? err.message : "An unknown error occurred.";
        console.error("[get_cves_vulnerabilities_error]", message);
        return { cves: [], error: message };
    }
}

export default async function VulnerabilitiesPage() {
  const { cves, error } = await getCves();

  if (error) {
    console.error("[get_cves_vulnerabilities_error]", error);
  }

  return (
    <div className="p-4 md:p-6">
      <div className="space-y-2 mb-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Vulnerability Feed</h1>
        <p className="text-muted-foreground">
          A real-time feed of the latest vulnerabilities from the National Vulnerability Database.
        </p>
      </div>
      {error ? (
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error Loading Vulnerabilities</AlertTitle>
            <AlertDescription>
                <p>{error}</p>
                <p className="mt-2 text-xs">Please ensure your NVD_API_KEY is correct in the .env file and that the NVD services are available.</p>
            </AlertDescription>
        </Alert>
      ) : (
        <CveTable initialCves={cves} />
      )}
    </div>
  );
}

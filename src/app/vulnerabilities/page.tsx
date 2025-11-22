
import { CveTable } from "@/components/dashboard/cve-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { CVE } from "@/types/cve";
import { fetchCves } from "@/lib/data";


export default async function VulnerabilitiesPage() {
  let cves: CVE[] = [];
  let error: string | null = null;

  try {
    const params = new URLSearchParams();
    params.append('resultsPerPage', '1000');
    const data = await fetchCves(params);
    cves = data.cves;
  } catch (err) {
    const message = err instanceof Error ? err.message : "An unknown error occurred during data fetching.";
    console.error("[get_cves_vulnerabilities_error]", message);
    error = message;
  }

  return (
    <div className="p-4 md:p-6 animate-fade-in-up">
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

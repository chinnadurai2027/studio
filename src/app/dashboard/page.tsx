
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { CVE } from "@/types/cve";

export default async function DashboardPage() {
  let cves: CVE[] = [];
  let error: string | undefined;

  try {
    // This URL must be absolute when fetching from a Server Component
    const url = `http://localhost:3000/api/nvd?resultsPerPage=1000`;
    const response = await fetch(url, { next: { revalidate: 3600 } }); // Revalidate every hour
    
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch data from the internal NVD API.');
    }
    const data = await response.json();
    cves = data.cves;

  } catch (err) {
     const message = err instanceof Error ? err.message : "An unknown error occurred during data fetching.";
     console.error("[get_cves_dashboard_error]", message);
     error = message;
  }

  return <DashboardContent initialCves={cves} error={error} />;
}

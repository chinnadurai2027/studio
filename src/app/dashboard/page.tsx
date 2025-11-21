
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { CVE } from "@/types/cve";

async function getCves(): Promise<{cves: CVE[], error?: string}> {
  // Always fetch from the internal API route which handles auth and enrichment
  // This URL needs to be absolute when fetching from a Server Component
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  const url = `${baseUrl}/api/nvd?resultsPerPage=1000`;
  
  try {
    const response = await fetch(url, { next: { revalidate: 3600 } }); // Revalidate every hour
    
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch data from the internal NVD API.');
    }
    const data = await response.json();
    return { cves: data.cves };

  } catch (error) {
     const message = error instanceof Error ? error.message : "An unknown error occurred during data fetching.";
     console.error("[get_cves_dashboard_error]", message);
     return { cves: [], error: message };
  }
}


export default async function DashboardPage() {
  const { cves, error } = await getCves();
  return <DashboardContent initialCves={cves} error={error} />;
}

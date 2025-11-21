
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { CVE } from "@/types/cve";

async function getCves() {
    try {
        // Fetch from the internal API route
        const res = await fetch('http://localhost:3000/api/nvd?resultsPerPage=1000', { next: { revalidate: 3600 } });

        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`Failed to fetch data from API: ${res.status} ${errorText}`);
        }
        
        const data = await res.json();
        return { cves: data.cves as CVE[], error: null };

    } catch (err) {
        const message = err instanceof Error ? err.message : "An unknown error occurred during data fetching.";
        console.error("[get_cves_dashboard_error]", message);
        return { cves: [], error: message };
    }
}


export default async function DashboardPage() {
  const { cves, error } = await getCves();

  if (error) {
    console.error("[get_cves_dashboard_error]", error);
  }

  return <DashboardContent initialCves={cves} error={error} />;
}

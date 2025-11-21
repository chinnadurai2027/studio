
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { CVE } from "@/types/cve";
import { fetchCves } from "@/lib/data";

export default async function DashboardPage() {
  let cves: CVE[] = [];
  let error: string | null = null;
  
  try {
    const params = new URLSearchParams();
    params.append('resultsPerPage', '1000');
    const data = await fetchCves(params);
    cves = data.cves;
  } catch (err) {
      const message = err instanceof Error ? err.message : "An unknown error occurred during data fetching.";
      console.error("[get_cves_dashboard_error]", message);
      error = message;
  }

  return <DashboardContent initialCves={cves} error={error} />;
}

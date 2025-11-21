
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { getCves } from "@/lib/data/cve";

export default async function DashboardPage() {
  const { cves, error } = await getCves({ resultsPerPage: '1000' });

  if (error) {
    console.error("[get_cves_dashboard_error]", error);
  }

  return <DashboardContent initialCves={cves} error={error} />;
}

// This is a placeholder for the vulnerabilities page.
// You can build out this page with components to display and manage CVEs.

import { CveTable } from "@/components/dashboard/cve-table";
import { mockCVEs } from "@/lib/mock-data-temp";


export default function VulnerabilitiesPage() {
  return (
    <div className="p-4 md:p-6">
      <h2 className="text-2xl font-bold tracking-tight font-headline mb-4">Vulnerabilities</h2>
      <p className="text-muted-foreground mb-6">
        Search, filter, and explore all identified vulnerabilities.
      </p>
      <CveTable initialCves={mockCVEs} />
    </div>
  );
}

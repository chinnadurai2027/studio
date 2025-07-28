
import { CveTable } from "@/components/dashboard/cve-table";
import { mockCVEs } from "@/lib/mock-data-temp";


export default function VulnerabilitiesPage() {
  return (
    <div className="p-4 md:p-6">
      <div className="space-y-2 mb-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Vulnerability Feed</h1>
        <p className="text-muted-foreground">
          Search, filter, and explore all identified vulnerabilities from the database.
        </p>
      </div>
      <CveTable initialCves={mockCVEs} />
    </div>
  );
}

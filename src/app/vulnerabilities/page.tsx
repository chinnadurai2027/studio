
"use client";

import { CveTable } from "@/components/dashboard/cve-table";
import { useEffect, useState } from "react";
import { CVE } from "@/types/cve";
import { Skeleton } from "@/components/ui/skeleton";

export default function VulnerabilitiesPage() {
  const [cves, setCves] = useState<CVE[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCves = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/cves?limit=1000');
        const data = await res.json();
        setCves(data.cves);
      } catch (error) {
        console.error("Failed to fetch vulnerabilities", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCves();
  }, []);

  return (
    <div className="p-4 md:p-6">
      <div className="space-y-2 mb-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Vulnerability Feed</h1>
        <p className="text-muted-foreground">
          Search, filter, and explore all identified vulnerabilities from the database.
        </p>
      </div>
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <CveTable initialCves={cves} />
      )}
    </div>
  );
}

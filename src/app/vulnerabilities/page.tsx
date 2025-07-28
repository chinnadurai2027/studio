
"use client";

import { CveTable } from "@/components/dashboard/cve-table";
import { useEffect, useState } from "react";
import { CVE } from "@/types/cve";
import { Skeleton } from "@/components/ui/skeleton";
import { subDays, format } from 'date-fns';

export default function VulnerabilitiesPage() {
  const [cves, setCves] = useState<CVE[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCves = async () => {
      try {
        setLoading(true);
        const endDate = new Date();
        const startDate = subDays(endDate, 30);
        
        const from = format(startDate, "yyyy-MM-dd");
        const to = format(endDate, "yyyy-MM-dd");
        
        const res = await fetch(`/api/nvd?startDate=${from}&endDate=${to}`);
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
          A real-time feed of vulnerabilities published in the last 30 days from the NVD.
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

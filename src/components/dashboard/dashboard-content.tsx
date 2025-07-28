
"use client";

import { useEffect, useState } from "react";
import type { CVE, CVEStats } from "@/types/cve";
import { SummaryCard } from "./summary-card";
import { CveCharts } from "./cve-charts";
import { CveTable } from "./cve-table";
import {
  AlertCircle,
  Package,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";

export function DashboardContent() {
  const [stats, setStats] = useState<CVEStats | null>(null);
  const [cves, setCves] = useState<CVE[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        
        const cvesRes = await fetch("/api/nvd");

        if (!cvesRes.ok) {
          throw new Error(`Failed to fetch CVEs from NVD: ${cvesRes.statusText}`);
        }

        const cvesData = await cvesRes.json();
        const fetchedCves: CVE[] = cvesData.cves || [];
        setCves(fetchedCves);

        // Derive simple stats from the fetched data
        if(fetchedCves.length > 0) {
            const criticalThisWeek = fetchedCves.filter(c => c.severity === 'CRITICAL').length;
            setStats({
                totalToday: fetchedCves.length, // NVD API returns recent CVEs
                criticalThisWeek,
                mostAffectedProduct: "N/A", // Cannot be calculated from a small batch
                mostCommonCwe: "N/A", // Cannot be calculated from a small batch
            });
        } else {
            setStats({ totalToday: 0, criticalThisWeek: 0, mostAffectedProduct: '-', mostCommonCwe: '-' });
        }

      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
        setError(error instanceof Error ? error.message : "An unknown error occurred");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="p-4 md:p-6">
        <DashboardSkeleton />
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="p-4 md:p-6 text-center text-red-500">
        <p>Error loading dashboard: {error}</p>
        <p>Please check your NVD_API_KEY and network connection.</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 grid gap-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Dashboard Overview</h1>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
            title="Recent CVEs"
            value={stats?.totalToday.toString() || "0"}
            icon={<ShieldCheck className="text-green-500" />}
            />
            <SummaryCard
            title="Recent Critical"
            value={stats?.criticalThisWeek.toString() || "0"}
            icon={<ShieldAlert className="text-red-500" />}
            />
            <SummaryCard
            title="Most Affected Product"
            value={stats?.mostAffectedProduct || "-"}
            icon={<Package className="text-primary" />}
            />
            <SummaryCard
            title="Most Common CWE"
            value={stats?.mostCommonCwe || "-"}
            icon={<AlertCircle className="text-accent" />}
            />
        </div>

        {cves && cves.length > 0 ? <CveCharts cves={cves} /> : <Card><CardHeader><CardTitle>No Chart Data</CardTitle></CardHeader><CardContent><p>Not enough CVE data to render charts.</p></CardContent></Card>}

        {cves && cves.length > 0 ? <CveTable initialCves={cves} /> : <Card><CardHeader><CardTitle>No Vulnerabilities</CardTitle></CardHeader><CardContent><p>No CVE data found from NVD.</p></CardContent></Card>}
    </div>
  );
}

function DashboardSkeleton() {
    return (
        <div className="grid gap-6">
            <Skeleton className="h-9 w-64" />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-32 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
            </div>
            <div className="grid gap-6 lg:grid-cols-5">
                <Skeleton className="h-80 lg:col-span-3 rounded-xl" />
                <Skeleton className="h-80 lg:col-span-2 rounded-xl" />
            </div>
            <Skeleton className="h-96 rounded-xl" />
        </div>
    )
}

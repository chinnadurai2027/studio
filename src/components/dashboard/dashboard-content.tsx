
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
import { subDays, startOfDay, isSameDay } from 'date-fns';


function calculateStats(cves: CVE[]): CVEStats {
    if (!cves || cves.length === 0) {
        return {
            totalToday: 0,
            criticalThisWeek: 0,
            mostAffectedProduct: '-',
            mostCommonCwe: '-',
        };
    }
    const now = new Date();
    const startOfThisWeek = startOfDay(subDays(now, 7));

    let totalToday = 0;
    let criticalThisWeek = 0;
    const productCounts: { [key: string]: number } = {};
    const cweCounts: { [key: string]: number } = {};

    cves.forEach(cve => {
      if (!cve.publishedDate) return;
      const publishedDate = new Date(cve.publishedDate);

      if (isSameDay(publishedDate, now)) {
        totalToday++;
      }
      if (publishedDate >= startOfThisWeek && cve.severity === 'CRITICAL') {
        criticalThisWeek++;
      }
      if (cve.affectedProducts && Array.isArray(cve.affectedProducts)) {
        cve.affectedProducts.forEach(product => {
          if (product && product !== 'N/A') {
            productCounts[product] = (productCounts[product] || 0) + 1;
          }
        });
      }
      if (cve.cweId && cve.cweId !== 'N/A') {
        cweCounts[cve.cweId] = (cweCounts[cve.cweId] || 0) + 1;
      }
    });

    const mostAffectedProduct = Object.keys(productCounts).length > 0
        ? Object.keys(productCounts).reduce((a, b) => productCounts[a] > productCounts[b] ? a : b)
        : "-";
        
    const mostCommonCwe = Object.keys(cweCounts).length > 0
        ? Object.keys(cweCounts).reduce((a, b) => cweCounts[a] > cweCounts[b] ? a : b)
        : "-";

    return {
      totalToday,
      criticalThisWeek,
      mostAffectedProduct,
      mostCommonCwe,
    };
}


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
        
        const res = await fetch("/api/nvd");
        if (!res.ok) {
          throw new Error(`Failed to fetch NVD data: ${res.statusText}`);
        }
        const data = await res.json();
        const fetchedCves = data.cves || [];
        setCves(fetchedCves);
        setStats(calculateStats(fetchedCves));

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
        <p>Please ensure your NVD_API_KEY is set correctly in the .env file.</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 grid gap-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Dashboard Overview</h1>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
            title="Total CVEs Today"
            value={stats?.totalToday.toString() || "0"}
            icon={<ShieldCheck className="text-green-500" />}
            />
            <SummaryCard
            title="Critical This Week"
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

        {cves && cves.length > 0 ? <CveTable initialCves={cves} /> : <Card><CardHeader><CardTitle>No Vulnerabilities</CardTitle></CardHeader><CardContent><p>No CVE data found.</p></CardContent></Card>}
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

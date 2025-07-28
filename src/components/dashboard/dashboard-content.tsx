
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
import { subDays, startOfDay, isSameDay, parseISO, format } from 'date-fns';


function calculateStats(cves: CVE[]): CVEStats {
    if (cves.length === 0) {
        return {
            totalToday: 0,
            criticalThisWeek: 0,
            mostAffectedProduct: '-',
            mostCommonCwe: '-',
        };
    }

    const now = new Date();
    const twentyFourHoursAgo = subDays(now, 1);
    const startOfThisWeek = startOfDay(subDays(now, 7));

    let totalLast24Hours = 0;
    let criticalThisWeek = 0;
    const productCounts: { [key: string]: number } = {};
    const cweCounts: { [key: string]: number } = {};

    cves.forEach(cve => {
      if (!cve.publishedDate) return;
      const publishedDate = parseISO(cve.publishedDate);

      // Total CVEs in the last 24 hours
      if (publishedDate >= twentyFourHoursAgo) {
        totalLast24Hours++;
      }

      // Critical This Week
      if (publishedDate >= startOfThisWeek && cve.severity === 'CRITICAL') {
        criticalThisWeek++;
      }

      // Product Counts
      if (cve.affectedProducts && Array.isArray(cve.affectedProducts)) {
        cve.affectedProducts.forEach(product => {
          if (product && product !== 'N/A') {
            productCounts[product] = (productCounts[product] || 0) + 1;
          }
        });
      }
      
      // CWE Counts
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
      totalToday: totalLast24Hours, // The key is 'totalToday' but it represents the last 24 hours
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
        
        const endDate = new Date();
        const startDate = subDays(endDate, 90); // Fetch last 90 days for better stats
        
        const from = format(startDate, "yyyy-MM-dd");
        const to = format(endDate, "yyyy-MM-dd");

        const res = await fetch(`/api/nvd?startDate=${from}&endDate=${to}`);

        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.message || `Failed to fetch CVEs: ${res.statusText}`);
        }

        const data = await res.json();
        const cvesData = data.cves || [];
        
        setCves(cvesData);
        setStats(calculateStats(cvesData));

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
        <p>This may be due to a missing or invalid NVD API key in your environment settings.</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 grid gap-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Dashboard Overview</h1>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
            title="Recent CVEs (24h)"
            value={stats?.totalToday.toString() || "0"}
            icon={<ShieldCheck className="text-green-500" />}
            />
            <SummaryCard
            title="Critical (7d)"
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


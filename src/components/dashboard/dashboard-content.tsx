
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
  Activity,
  FileCode,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { subDays, isToday, parseISO, format } from 'date-fns';
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";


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
    const startOfThisWeek = subDays(now, 7);

    let totalToday = 0;
    let criticalThisWeek = 0;
    const productCounts: { [key: string]: number } = {};
    const cweCounts: { [key: string]: number } = {};

    cves.forEach(cve => {
      if (!cve.publishedDate) return;
      const publishedDate = parseISO(cve.publishedDate);

      if (isToday(publishedDate)) {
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
        
        const endDate = new Date();
        const startDate = subDays(endDate, 365); // Fetch for a year for better chart data

        const pubStartDate = format(startDate, "yyyy-MM-dd'T'00:00:00.000");
        const pubEndDate = format(endDate, "yyyy-MM-dd'T'23:59:59.999");
        
        const res = await fetch(`/api/nvd?resultsPerPage=2000&pubStartDate=${encodeURIComponent(pubStartDate)}&pubEndDate=${encodeURIComponent(pubEndDate)}`);

        if (!res.ok) {
            let errorMsg = `Failed to fetch data from NVD API.`;
            try {
                const errorData = await res.json();
                if(errorData.message && errorData.message.includes('API key')) {
                  errorMsg = 'The NVD_API_KEY is missing or invalid. Please add it to your .env file to use the app.';
                } else if (errorData.message) {
                  errorMsg = errorData.message;
                }
            } catch (e) {
                // Ignore if response is not json
            }
            throw new Error(errorMsg);
        }

        const data = await res.json();
        const cvesData: CVE[] = data.cves;
        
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
      <div className="p-4 md:p-6">
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error Loading Dashboard</AlertTitle>
            <AlertDescription>
                {error}
            </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 grid gap-6">
        <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Threat Intelligence Dashboard</h1>
            <p className="text-muted-foreground">Your real-time command center for vulnerability intelligence.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
            title="CVEs Published Today"
            value={stats?.totalToday.toString() || "0"}
            icon={<Activity className="text-green-400" />}
            />
            <SummaryCard
            title="Critical Threats (This Week)"
            value={stats?.criticalThisWeek.toString() || "0"}
            icon={<ShieldAlert className="text-red-400" />}
            />
            <SummaryCard
            title="Top Affected Product (30d)"
            value={stats?.mostAffectedProduct || "-"}
            icon={<Package className="text-sky-400" />}
            />
            <SummaryCard
            title="Most Common Weakness (30d)"
            value={stats?.mostCommonCwe || "-"}
            icon={<FileCode className="text-amber-400" />}
            />
        </div>

        {cves && cves.length > 0 ? <CveCharts cves={cves} /> : <Card><CardHeader><CardTitle>No Chart Data</CardTitle></CardHeader><CardContent><p>Not enough CVE data to render charts.</p></CardContent></Card>}

        {cves && cves.length > 0 ? <CveTable initialCves={cves.slice(0,100)} /> : <Card><CardHeader><CardTitle>No Vulnerabilities</CardTitle></CardHeader><CardContent><p>No CVE data found for the last year.</p></CardContent></Card>}
    </div>
  );
}

function DashboardSkeleton() {
    return (
        <div className="grid gap-6">
            <div className="space-y-2">
                <Skeleton className="h-9 w-48" />
                <Skeleton className="h-5 w-80" />
            </div>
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

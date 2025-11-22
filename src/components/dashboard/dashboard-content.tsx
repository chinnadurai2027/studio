
"use client";

import type { CVE, CVEStats } from "@/types/cve";
import { SummaryCard } from "./summary-card";
import { CveCharts } from "./cve-charts";
import { CveTable } from "./cve-table";
import {
  AlertCircle,
  Package,
  ShieldAlert,
  FileCode,
  CalendarDays,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { parseISO, isSameYear } from 'date-fns';
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";


function calculateStats(cves: CVE[]): CVEStats {
    if (cves.length === 0) {
        return {
            totalThisYear: 0,
            criticalThisYear: 0,
            mostAffectedProduct: '-',
            mostCommonCwe: '-',
        };
    }

    const now = new Date();

    let totalThisYear = 0;
    let criticalThisYear = 0;
    const productCounts: { [key: string]: number } = {};
    const cweCounts: { [key: string]: number } = {};

    cves.forEach(cve => {
      if (!cve.publishedDate) return;
      const publishedDate = parseISO(cve.publishedDate);

      if (isSameYear(publishedDate, now)) {
        totalThisYear++;
        if (cve.severity === 'CRITICAL') {
          criticalThisYear++;
        }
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
      totalThisYear,
      criticalThisYear,
      mostAffectedProduct,
      mostCommonCwe,
    };
}

interface DashboardContentProps {
    initialCves: CVE[];
    error?: string | null;
}

export function DashboardContent({ initialCves, error }: DashboardContentProps) {
  const stats = calculateStats(initialCves);

  if (!initialCves && !error) {
    return (
      <div className="p-4 md:p-6">
        <DashboardSkeleton />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
        <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Threat Intelligence Dashboard</h1>
            <p className="text-muted-foreground">Your real-time command center for vulnerability intelligence.</p>
        </div>
         {error && (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error Loading Dashboard Data</AlertTitle>
                <AlertDescription>
                   <p>{error}</p>
                   <p className="mt-2 text-xs">Please ensure your NVD_API_KEY is correct in the .env file and that the NVD services are available. You may need to request a new key from the NVD website.</p>
                </AlertDescription>
            </Alert>
         )}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
            title="CVEs Published This Year"
            value={stats?.totalThisYear.toString() || "0"}
            icon={<CalendarDays className="text-green-400" />}
            />
            <SummaryCard
            title="Critical Threats (This Year)"
            value={stats?.criticalThisYear.toString() || "0"}
            icon={<ShieldAlert className="text-red-400" />}
            />
            <SummaryCard
            title="Top Affected Product (Recent)"
            value={stats?.mostAffectedProduct || "-"}
            icon={<Package className="text-sky-400" />}
            />
            <SummaryCard
            title="Most Common Weakness (Recent)"
            value={stats?.mostCommonCwe || "-"}
            icon={<FileCode className="text-amber-400" />}
            />
        </div>

        {initialCves && initialCves.length > 0 ? <CveCharts cves={initialCves} /> : <Card><CardHeader><CardTitle>No Chart Data</CardTitle></CardHeader><CardContent><p>Not enough CVE data to render charts.</p></CardContent></Card>}

        {initialCves && initialCves.length > 0 ? <CveTable initialCves={initialCves} /> : <Card><CardHeader><CardTitle>No Vulnerabilities</CardTitle></CardHeader><CardContent><p>No CVE data found. This may be due to the API error above.</p></CardContent></Card>}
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

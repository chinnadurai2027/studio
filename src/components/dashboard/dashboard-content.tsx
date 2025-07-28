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

export function DashboardContent() {
  const [stats, setStats] = useState<CVEStats | null>(null);
  const [cves, setCves] = useState<CVE[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [statsRes, cvesRes] = await Promise.all([
          fetch("/api/cves/stats"),
          fetch("/api/cves?limit=100"), // Fetch all for charting
        ]);
        const statsData = await statsRes.json();
        const cvesData = await cvesRes.json();
        setStats(statsData);
        setCves(cvesData.cves);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="grid gap-6">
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
          icon={<Package className="text-blue-500" />}
        />
        <SummaryCard
          title="Most Common CWE"
          value={stats?.mostCommonCwe || "-"}
          icon={<AlertCircle className="text-yellow-500" />}
        />
      </div>

      <CveCharts cves={cves} />

      <CveTable initialCves={cves} />
    </div>
  );
}

function DashboardSkeleton() {
    return (
        <div className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
            </div>
            <div className="grid gap-6 lg:grid-cols-5">
                <Skeleton className="h-80 lg:col-span-3" />
                <Skeleton className="h-80 lg:col-span-2" />
            </div>
            <Skeleton className="h-96" />
        </div>
    )
}


"use client";

import { CveTable } from "@/components/dashboard/cve-table";
import { useEffect, useState } from "react";
import { CVE } from "@/types/cve";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export default function VulnerabilitiesPage() {
  const [cves, setCves] = useState<CVE[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCves = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/nvd`);
        if (!res.ok) {
           throw new Error("Failed to fetch vulnerabilities from the NVD API.");
        }
        const data = await res.json();
        setCves(data.cves);
      } catch (error) {
        console.error("Failed to fetch vulnerabilities", error);
        setError(error instanceof Error ? error.message : "An unknown error occurred.");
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
          A real-time feed of the latest vulnerabilities from the National Vulnerability Database.
        </p>
      </div>
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : error ? (
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
                {error}
            </AlertDescription>
        </Alert>
      ) : (
        <CveTable initialCves={cves} />
      )}
    </div>
  );
}

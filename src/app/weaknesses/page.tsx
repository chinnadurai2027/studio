
"use client";

import { CVE } from '@/types/cve';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Siren, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { subDays, format } from 'date-fns';
import { transformNvdToCve } from '@/lib/utils';
import Link from 'next/link';
import React, { useMemo } from 'react';

interface CweSummary {
  id: string;
  count: number;
  criticalCount: number;
  highCount: number;
  avgCvss: number;
}

interface WeaknessesClientPageProps {
    cves: CVE[];
    error?: string | null;
}

function WeaknessesClientPage({ cves = [], error }: WeaknessesClientPageProps) {
    const cweSummaries = useMemo<CweSummary[]>(() => {
        if (!cves) return [];
        const cweMap: { [key: string]: { cves: any[] } } = {};

        cves.forEach(cve => {
            if (!cve.cweId || cve.cweId === 'N/A') return;
            if (!cweMap[cve.cweId]) {
                cweMap[cve.cweId] = { cves: [] };
            }
            cweMap[cve.cweId].cves.push(cve);
        });

        return Object.entries(cweMap)
            .map(([id, data]) => {
                const count = data.cves.length;
                const criticalCount = data.cves.filter(c => c.severity === 'CRITICAL').length;
                const highCount = data.cves.filter(c => c.severity === 'HIGH').length;
                const totalCvss = data.cves.reduce((acc, c) => acc + c.cvssScore, 0);
                const avgCvss = totalCvss / count;

                return { id, count, criticalCount, highCount, avgCvss };
            })
            .sort((a, b) => b.count - a.count);
    }, [cves]);
    
    if (error) {
       return (
         <div className="p-4 md:p-6">
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        </div>
       )
    }

    return (
        <div className="p-4 md:p-6 grid gap-6 animate-fade-in">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
                    <Siren className="w-8 h-8 text-primary" />
                    Weakness Analysis
                </h1>
                <p className="text-muted-foreground">
                    An aggregated view of Common Weakness Enumerations (CWEs) from recent vulnerabilities.
                </p>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>CWE Summary</CardTitle>
                    <CardDescription>Click on a CWE ID to perform a deep-dive AI analysis.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>CWE ID</TableHead>
                                <TableHead className="text-center">Total CVEs</TableHead>
                                <TableHead className="text-center">Critical/High</TableHead>
                                <TableHead className="text-center">Avg. CVSS</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cweSummaries.map(cwe => (
                                <TableRow key={cwe.id}>
                                    <TableCell className="font-medium">{cwe.id}</TableCell>
                                    <TableCell className="text-center">{cwe.count}</TableCell>
                                    <TableCell className="text-center">
                                        <Badge variant="destructive" className="mr-1">{cwe.criticalCount}</Badge>
                                        <Badge variant="default">{cwe.highCount}</Badge>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <Badge variant={cwe.avgCvss > 7 ? 'destructive' : cwe.avgCvss > 4 ? 'secondary' : 'outline'}>
                                            {cwe.avgCvss.toFixed(1)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href={`/cwe/${cwe.id}`}>Analyze</Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}


// This Server Component fetches the data and passes it to the Client Component.
export default function WeaknessesPage() {
  const [cves, setCves] = React.useState<CVE[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function getCves() {
      try {
        // This fetch call runs on the client-side
        const res = await fetch(`/api/nvd?resultsPerPage=2000`);
        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(`Failed to fetch weaknesses from the NVD API. ${errorText}`);
        }
        const data = await res.json();
        setCves(data.cves);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An unknown error occurred");
      } finally {
        setLoading(false);
      }
    }
    getCves();
  }, []);

  if (loading) {
      // You can return a skeleton loader here
      return <div className="p-4 md:p-6">Loading...</div>
  }

  return <WeaknessesClientPage cves={cves} error={error} />;
}

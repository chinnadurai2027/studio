
"use client";

import { useMemo } from 'react';
import * as React from 'react';
import Link from 'next/link';
import type { CVE } from '@/types/cve';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Siren, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

interface CweSummary {
  id: string;
  count: number;
  criticalCount: number;
  highCount: number;
  avgCvss: number;
}

interface WeaknessesPageContentProps {
    cves: CVE[];
}

function WeaknessesPageContent({ cves = [] }: WeaknessesPageContentProps) {
    const cweSummaries = useMemo<CweSummary[]>(() => {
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

// NOTE: This file is now a Client Component boundary.
// The default export is a wrapper that fetches data on the server and passes it to the client component.
// This is to keep the interactive parts (useMemo) on the client, and data fetching on the server.
// For the purpose of this exercise, the data-fetching remains in this file.

async function getCves() {
    // This function runs on the server.
    const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/nvd?resultsPerPage=2000`, { next: { revalidate: 3600 } });
    if (!res.ok) {
        const errorBody = await res.text();
        console.error("Failed to fetch weaknesses from the NVD API.", errorBody);
        throw new Error("Failed to fetch weaknesses from the NVD API. Check server logs for details.");
    }
    const data = await res.json();
    return data.cves as CVE[];
}

export default function WeaknessesPageWrapper() {
    const [cves, setCves] = React.useState<CVE[]>([]);
    const [error, setError] = React.useState<string | null>(null);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        getCves()
            .then(data => setCves(data))
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
             <div className="p-4 md:p-6 grid gap-6">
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
                        <CardDescription>Loading data...</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-48 w-full bg-muted animate-pulse rounded-md" />
                    </CardContent>
                </Card>
            </div>
        )
    }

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
    
    return <WeaknessesPageContent cves={cves} />;
}

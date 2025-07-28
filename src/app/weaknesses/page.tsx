
"use client";

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { CVE } from '@/types/cve';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Siren, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

interface CweSummary {
  id: string;
  count: number;
  criticalCount: number;
  highCount: number;
  avgCvss: number;
}

export default function WeaknessesPage() {
    const [cves, setCves] = useState<CVE[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchCves = async () => {
            try {
                setLoading(true);
                const res = await fetch('/api/nvd');
                 if (!res.ok) {
                    throw new Error("Failed to fetch weaknesses from the NVD API.");
                }
                const data = await res.json();
                setCves(data.cves);
            } catch (error) {
                console.error("Failed to fetch weaknesses", error);
                setError(error instanceof Error ? error.message : "An unknown error occurred.");
            } finally {
                setLoading(false);
            }
        };
        fetchCves();
    }, []);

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
                    <CardDescription>Click on a CWE ID to perform a deep-dive AI analysis.</CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="space-y-2">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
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
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

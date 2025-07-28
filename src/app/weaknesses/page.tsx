
"use client";

import { useMemo } from 'react';
import Link from 'next/link';
import { mockCVEs } from '@/lib/mock-data-temp';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Siren } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CweSummary {
  id: string;
  count: number;
  criticalCount: number;
  highCount: number;
  avgCvss: number;
}

export default function WeaknessesPage() {
    const cweSummaries = useMemo<CweSummary[]>(() => {
        const cweMap: { [key: string]: { cves: any[] } } = {};

        mockCVEs.forEach(cve => {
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
    }, []);

    return (
        <div className="p-4 md:p-6 grid gap-6">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
                    <Siren className="w-8 h-8 text-primary" />
                    Weakness Analysis
                </h1>
                <p className="text-muted-foreground">
                    An aggregated view of all Common Weakness Enumerations (CWEs) found in the dataset.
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

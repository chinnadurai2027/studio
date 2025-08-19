
"use client";

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowUpDown, Siren, BarChart, TrendingUp, TrendingDown, Info } from 'lucide-react';

export interface CweSummary {
    id: string;
    count: number;
    criticalCount: number;
    highCount: number;
    avgCvss: number;
}

interface WeaknessesClientPageProps {
    initialSummaries: CweSummary[];
}

export function WeaknessesClientPage({ initialSummaries }: WeaknessesClientPageProps) {
    const [summaries] = useState<CweSummary[]>(initialSummaries);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState<{ key: keyof CweSummary, direction: 'asc' | 'desc' }>({ key: 'count', direction: 'desc' });

    const sortedSummaries = useMemo(() => {
        let filtered = summaries.filter(s => s.id.toLowerCase().includes(searchTerm.toLowerCase()));
        
        filtered.sort((a, b) => {
            if (a[sortConfig.key] < b[sortConfig.key]) {
                return sortConfig.direction === 'asc' ? -1 : 1;
            }
            if (a[sortConfig.key] > b[sortConfig.key]) {
                return sortConfig.direction === 'asc' ? 1 : -1;
            }
            return 0;
        });

        return filtered;
    }, [summaries, searchTerm, sortConfig]);

    const handleSort = (key: keyof CweSummary) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const getSortIndicator = (key: keyof CweSummary) => {
        if (sortConfig.key !== key) return <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />;
        if (sortConfig.direction === 'desc') return <TrendingDown className="ml-2 h-4 w-4 text-primary" />;
        return <TrendingUp className="ml-2 h-4 w-4 text-primary" />;
    };

    return (
        <>
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
                <Siren className="w-8 h-8 text-primary" />
                Weakness Analysis
                </h1>
                <p className="text-muted-foreground">
                An aggregated view of Common Weakness Enumerations (CWEs) from recent CVEs.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>CWE Summary</CardTitle>
                    <CardDescription>
                        A list of weaknesses, sortable and filterable. Click on a CWE ID for an AI-powered root cause analysis.
                    </CardDescription>
                     <div className="pt-2">
                        <Input
                            placeholder="Filter by CWE ID..."
                            className="max-w-md"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="cursor-pointer" onClick={() => handleSort('id')}>
                                    <div className="flex items-center">CWE ID {getSortIndicator('id')}</div>
                                </TableHead>
                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort('count')}>
                                    <div className="flex items-center justify-end">Total CVEs {getSortIndicator('count')}</div>
                                </TableHead>
                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort('criticalCount')}>
                                    <div className="flex items-center justify-end">Critical Count {getSortIndicator('criticalCount')}</div>
                                </TableHead>
                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort('highCount')}>
                                    <div className="flex items-center justify-end">High Count {getSortIndicator('highCount')}</div>
                                </TableHead>
                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort('avgCvss')}>
                                    <div className="flex items-center justify-end">Avg. CVSS {getSortIndicator('avgCvss')}</div>
                                </TableHead>
                                 <TableHead className="text-center">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedSummaries.map((summary) => (
                                <TableRow key={summary.id}>
                                    <TableCell className="font-medium">{summary.id}</TableCell>
                                    <TableCell className="text-right">{summary.count}</TableCell>
                                    <TableCell className="text-right">{summary.criticalCount}</TableCell>
                                    <TableCell className="text-right">{summary.highCount}</TableCell>
                                    <TableCell className="text-right">{summary.avgCvss.toFixed(1)}</TableCell>
                                    <TableCell className="text-center">
                                         <Button variant="outline" size="sm" asChild>
                                            <Link href={`/cwe/${summary.id}`}>
                                                <Info className="mr-2 h-4 w-4" /> Analyze
                                            </Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </>
    );
}



"use client";

import * as React from "react";
import { useMemo } from 'react';
import Link from 'next/link';
import type { CVE } from '@/types/cve';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Siren, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { subDays, format } from 'date-fns';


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

async function getCves(): Promise<CVE[]> {
  const API_KEY = process.env.NVD_API_KEY;
  if (!API_KEY) {
    console.error("NVD_API_KEY is not set.");
    throw new Error('The NVD_API_KEY is missing or invalid. Please add it to your .env file to use the app.');
  }

  const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
  const CISA_KEV_URL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

  async function getCisaKevCatalog(): Promise<Set<string>> {
      try {
          const response = await fetch(CISA_KEV_URL, { next: { revalidate: 3600 } });
          if (!response.ok) return new Set();
          const data = await response.json();
          const kevSet = new Set<string>();
          if (data.vulnerabilities) {
              for (const vuln of data.vulnerabilities) {
                  kevSet.add(vuln.cveID);
              }
          }
          return kevSet;
      } catch (error) {
          console.error("[CISA_KEV_FETCH_ERROR]", error);
          return new Set();
      }
  }

  const nvdApiUrl = new URL(NVD_API_URL);
  const now = new Date();
  const ninetyDaysAgo = subDays(now, 90);
  nvdApiUrl.searchParams.append('pubStartDate', format(ninetyDaysAgo, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"));
  nvdApiUrl.searchParams.append('pubEndDate', format(now, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"));
  nvdApiUrl.searchParams.append('resultsPerPage', '2000');


  const [nvdResponse, cisaKevSet] = await Promise.all([
      fetch(nvdApiUrl.toString(), { headers: { 'apiKey': API_KEY } }),
      getCisaKevCatalog()
  ]);

  if (!nvdResponse.ok) {
      const errorBody = await nvdResponse.text();
      console.error("Failed to fetch weaknesses from the NVD API.", errorBody);
      throw new Error('Failed to fetch data from NVD API.');
  }

  const data = await nvdResponse.json();
  const nvdCves = data.vulnerabilities || [];

  const { transformNvdToCve } = await import('@/lib/utils');

  const RISK_WEIGHTS = { cvssScore: 0.4, cisaKev: 0.4, assetCriticality: 0.2 };
  const ASSET_CRITICALITY_MAP: { [key: string]: 'CRITICAL' | 'HIGH' | 'MEDIUM' } = {
    'apache': 'CRITICAL', 'microsoft': 'CRITICAL', 'linux': 'CRITICAL', 'apple': 'HIGH',
    'google': 'HIGH', 'adobe': 'HIGH', 'openssl': 'CRITICAL', 'node.js': 'HIGH', 'react': 'MEDIUM',
  };
  const CRITICALITY_SCORE_MAP = { CRITICAL: 10.0, HIGH: 8.0, MEDIUM: 5.0, LOW: 2.0 };

  function calculateOrganizationalRisk(cve: CVE): CVE {
      const isKev = cve.riskFactors?.cisaKev || false;
      let maxCriticalityScore = CRITICALITY_SCORE_MAP.LOW;
      let criticalAsset = 'Default';
      for (const product of cve.affectedProducts) {
          const lowerProduct = product.toLowerCase();
          for (const asset of Object.keys(ASSET_CRITICALITY_MAP)) {
              if (lowerProduct.includes(asset)) {
                  const assetCriticality = ASSET_CRITICALITY_MAP[asset];
                  const score = CRITICALITY_SCORE_MAP[assetCriticality];
                  if (score > maxCriticalityScore) {
                      maxCriticalityScore = score;
                      criticalAsset = `${product} (${assetCriticality})`;
                  }
              }
          }
      }
      const cvssComponent = cve.cvssScore * RISK_WEIGHTS.cvssScore;
      const kevComponent = (isKev ? 10.0 : 0) * RISK_WEIGHTS.cisaKev;
      const criticalityComponent = maxCriticalityScore * RISK_WEIGHTS.assetCriticality;
      const finalScore = cvssComponent + kevComponent + criticalityComponent;
      cve.organizationalRiskScore = parseFloat(finalScore.toFixed(1));
      cve.riskFactors = { ...cve.riskFactors, assetCriticality: { assetName: criticalAsset, score: maxCriticalityScore } };
      return cve;
  }
  
  let cves = nvdCves
    .map((v: any) => transformNvdToCve(v))
    .filter((cve: CVE | null): cve is CVE => cve !== null)
    .map((cve: CVE) => {
        cve.riskFactors = { cisaKev: cisaKevSet.has(cve.id) };
        return calculateOrganizationalRisk(cve);
    });

  return cves;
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

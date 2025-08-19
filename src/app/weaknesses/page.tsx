
import * as React from 'react';
import type { CVE } from '@/types/cve';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { WeaknessesClientPage, CweSummary } from '@/components/weaknesses/client-page';


async function getCveData(): Promise<{ summaries: CweSummary[], error: string | null }> {
    try {
        const API_KEY = process.env.NVD_API_KEY;
        if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
            throw new Error('The NVD_API_KEY is missing or invalid. Please add it to your .env file to use the app.');
        }

        const response = await fetch('https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=2000', {
            headers: { 'apiKey': API_KEY },
            next: { revalidate: 3600 } // Cache for 1 hour
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error("Failed to fetch weaknesses from the NVD API.", errorText);
            throw new Error("Failed to fetch weaknesses from the NVD API. The service may be unavailable or the API key could be invalid.");
        }
        
        const data = await response.json();
        const cves: CVE[] = (data.cves || []).map((v: any) => v.cve);

        const cweMap: { [key: string]: { cves: CVE[] } } = {};

        cves.forEach(cve => {
            const cweId = cve.weaknesses?.[0]?.description.find(d => d.lang === 'en')?.value;
            if (!cweId || cweId === 'N/A') return;
            
            if (!cweMap[cweId]) {
                cweMap[cweId] = { cves: [] };
            }
            cweMap[cweId].cves.push(cve);
        });

        const summaries = Object.entries(cweMap)
            .map(([id, data]) => {
                const count = data.cves.length;
                const criticalCount = data.cves.filter(c => c.metrics?.cvssMetricV31?.[0]?.cvssData.baseSeverity === 'CRITICAL').length;
                const highCount = data.cves.filter(c => c.metrics?.cvssMetricV31?.[0]?.cvssData.baseSeverity === 'HIGH').length;
                const totalCvss = data.cves.reduce((acc, c) => acc + (c.metrics?.cvssMetricV31?.[0]?.cvssData.baseScore || 0), 0);
                const avgCvss = count > 0 ? totalCvss / count : 0;

                return { id, count, criticalCount, highCount, avgCvss };
            })
            .sort((a, b) => b.count - a.count);
        
        return { summaries, error: null };

    } catch (err) {
        const message = err instanceof Error ? err.message : 'An unknown error occurred while fetching data.';
        console.error("Weakness page fetch error:", message);
        return { summaries: [], error: message };
    }
}


export default async function WeaknessesPage() {
    const { summaries, error } = await getCveData();

    return (
        <div className="p-4 md:p-6 grid gap-6 animate-fade-in">
             {error && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error Loading Weakness Data</AlertTitle>
                    <AlertDescription>
                        <p>{error}</p>
                        <p className="mt-2 text-xs">Please ensure your NVD_API_KEY is correct in the .env file and that the NVD services are available.</p>
                    </AlertDescription>
                </Alert>
             )}
            <WeaknessesClientPage initialSummaries={summaries} />
        </div>
    );
}

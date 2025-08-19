
import type { CVE } from '@/types/cve';
import { transformNvdToCve } from '@/lib/utils';
import { subDays, format } from 'date-fns';
import { WeaknessesClientPage } from '@/components/weaknesses/client-page';

async function getCves(): Promise<{ cves: CVE[], error: string | null }> {
    const API_KEY = process.env.NVD_API_KEY;
    if (!API_KEY) {
        console.error("NVD_API_KEY is not set.");
        return { cves: [], error: 'The NVD_API_KEY is missing or invalid. Please add it to your .env file to use the app.' };
    }

    try {
        const nvdApiUrl = new URL('https://services.nvd.nist.gov/rest/json/cves/2.0');
        const now = new Date();
        const ninetyDaysAgo = subDays(now, 90);
        nvdApiUrl.searchParams.append('pubStartDate', format(ninetyDaysAgo, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"));
        nvdApiUrl.searchParams.append('pubEndDate', format(now, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"));
        nvdApiUrl.searchParams.append('resultsPerPage', '2000');

        const response = await fetch(nvdApiUrl.toString(), { 
            headers: { 'apiKey': API_KEY },
            next: { revalidate: 3600 } 
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error("Failed to fetch weaknesses from the NVD API.", errorText);
            throw new Error("Failed to fetch weaknesses from the NVD API. Check server logs for details.");
        }
        
        const data = await response.json();
        const nvdCves = data.vulnerabilities || [];
        const cves = nvdCves.map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];

        return { cves, error: null };

    } catch (err) {
        console.error(err);
        return { cves: [], error: err instanceof Error ? err.message : 'An unknown error occurred while fetching data.' };
    }
}

export default async function WeaknessesPage() {
    const { cves, error } = await getCves();
    return <WeaknessesClientPage cves={cves} error={error} />;
}


import { NextResponse } from 'next/server';
import { CVE } from '@/types/cve';

const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const API_KEY = process.env.NVD_API_KEY;

function transformNvdToCve(nvdCve: any): CVE | null {
    try {
        const { cve } = nvdCve;
        if (!cve) return null;

        const cvssV31 = cve.metrics?.cvssMetricV31?.[0];
        if (!cvssV31) return null;

        const description = cve.descriptions.find((d: any) => d.lang === 'en')?.value || 'No description available.';
        const cweId = cve.weaknesses?.[0]?.description?.[0]?.value || 'N/A';
        
        const affectedProducts: string[] = [];
        if (cve.configurations && cve.configurations.length > 0) {
             for (const config of cve.configurations) {
                 if(config.nodes && config.nodes.length > 0) {
                    for(const node of config.nodes) {
                        if(node.cpeMatch && node.cpeMatch.length > 0) {
                            for(const cpe of node.cpeMatch) {
                                try {
                                    const parts = cpe.criteria.split(':');
                                    if(parts.length > 4) {
                                        const vendor = parts[3];
                                        const product = parts[4];
                                        const formattedName = `${vendor.charAt(0).toUpperCase() + vendor.slice(1)} ${product.charAt(0).toUpperCase() + product.slice(1)}`;
                                        if(!affectedProducts.includes(formattedName)) {
                                            affectedProducts.push(formattedName);
                                        }
                                    }
                                } catch (e) {
                                    // ignore parsing errors
                                }
                            }
                        }
                    }
                 }
             }
        }

        if (affectedProducts.length === 0) {
            affectedProducts.push("N/A");
        }


        return {
            id: cve.id,
            description,
            cvssScore: cvssV31.cvssData.baseScore,
            severity: cvssV31.cvssData.baseSeverity as CVE['severity'],
            publishedDate: cve.published,
            affectedProducts: affectedProducts,
            cweId: cweId,
            references: cve.references.map((r: any) => r.url),
        };
    } catch (error) {
        console.error(`Error transforming CVE with id ${nvdCve.cve?.id}:`, error);
        return null;
    }
}


export async function GET(request: Request) {
    if (!API_KEY) {
        return new NextResponse(JSON.stringify({ message: 'NVD API key is not configured on the server.' }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }

    try {
        const { searchParams } = new URL(request.url);
        const startDate = searchParams.get('startDate');
        const endDate = searchParams.get('endDate');

        let url = `${NVD_API_URL}?resultsPerPage=100`;

        if (startDate && endDate) {
            const pubStartDate = new Date(startDate).toISOString();
            const pubEndDate = new Date(endDate + 'T23:59:59.999Z').toISOString();
            url += `&pubStartDate=${pubStartDate}&pubEndDate=${pubEndDate}`;
        }
        
        const response = await fetch(url, { headers: { 'apiKey': API_KEY } });

        if (!response.ok) {
            const errorBody = await response.text();
            console.error("[NVD_API_ERROR]", response.status, errorBody);
            return new NextResponse(JSON.stringify({ message: 'Failed to fetch data from NVD API.', details: errorBody }), { status: response.status, headers: { 'Content-Type': 'application/json' }});
        }
        
        const data = await response.json();
        const nvdCves = data.vulnerabilities || [];
        const cves = nvdCves.map(transformNvdToCve).filter((cve: CVE | null): cve is CVE => cve !== null);
        
        return NextResponse.json({
            cves,
            total: cves.length,
        });

    } catch (error) {
        console.error("[API_NVD_ROUTE_ERROR]", error);
        return new NextResponse(JSON.stringify({ message: 'An internal server error occurred.', error: (error as Error).message }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }
}

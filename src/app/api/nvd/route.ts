
import { NextResponse } from 'next/server';
import { CVE } from '@/types/cve';
import { transformNvdToCve } from '@/lib/utils';

const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const API_KEY = process.env.NVD_API_KEY;

export async function GET(request: Request) {
    if (!API_KEY) {
        return new NextResponse(JSON.stringify({ message: 'NVD API key is not configured on the server.' }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }

    try {
        const { searchParams } = new URL(request.url);
        const params = new URLSearchParams();

        // Add parameters to the proxy request if they exist
        const resultsPerPage = searchParams.get('resultsPerPage');
        if (resultsPerPage) params.append('resultsPerPage', resultsPerPage);

        const pubStartDate = searchParams.get('pubStartDate');
        if (pubStartDate) params.append('pubStartDate', pubStartDate);
        
        const pubEndDate = searchParams.get('pubEndDate');
        if (pubEndDate) params.append('pubEndDate', pubEndDate);
        
        // If no other parameters are set, fetch a default number of results
        if (!params.toString()) {
            params.append('resultsPerPage', '100');
        }

        const url = `${NVD_API_URL}?${params.toString()}`;
        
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
            total: data.totalResults || cves.length,
        });

    } catch (error) {
        console.error("[API_NVD_ROUTE_ERROR]", error);
        return new NextResponse(JSON.stringify({ message: 'An internal server error occurred.', error: (error as Error).message }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }
}

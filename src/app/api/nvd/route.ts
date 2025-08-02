
import { NextResponse } from 'next/server';
import { CVE } from '@/types/cve';
import { transformNvdToCve } from '@/lib/utils';
import { subDays, format } from 'date-fns';

const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const CISA_KEV_URL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
const API_KEY = process.env.NVD_API_KEY;

// --- Configuration for Organizational Risk Scoring (Simulated) ---
// In a real app, this would come from a user's settings database.
const RISK_WEIGHTS = {
    cvssScore: 0.4,       // 40%
    cisaKev: 0.4,         // 40%
    assetCriticality: 0.2 // 20%
};

// Simplified mapping of product names to criticality levels.
const ASSET_CRITICALITY_MAP: { [key: string]: 'CRITICAL' | 'HIGH' | 'MEDIUM' } = {
    'apache': 'CRITICAL',
    'microsoft': 'CRITICAL',
    'linux': 'CRITICAL',
    'apple': 'HIGH',
    'google': 'HIGH',
    'adobe': 'HIGH',
    'openssl': 'CRITICAL',
    'node.js': 'HIGH',
    'react': 'MEDIUM',
};

const CRITICALITY_SCORE_MAP = {
    CRITICAL: 10.0,
    HIGH: 8.0,
    MEDIUM: 5.0,
    LOW: 2.0,
};
// --- End Configuration ---

async function getCisaKevCatalog(): Promise<Set<string>> {
    try {
        const response = await fetch(CISA_KEV_URL, { next: { revalidate: 3600 } }); // Cache for 1 hour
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
        return new Set(); // Return empty set on error
    }
}

function calculateOrganizationalRisk(cve: CVE): CVE {
    const isKev = cve.riskFactors?.cisaKev || false;
    
    // 1. Calculate Asset Criticality Score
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

    // 2. Normalize CVSS score to a 0-10 scale (it's already on this scale)
    const cvssComponent = cve.cvssScore * RISK_WEIGHTS.cvssScore;

    // 3. CISA KEV component (binary: 10 if present, 0 otherwise)
    const kevComponent = (isKev ? 10.0 : 0) * RISK_WEIGHTS.cisaKev;

    // 4. Asset Criticality component
    const criticalityComponent = maxCriticalityScore * RISK_WEIGHTS.assetCriticality;
    
    // 5. Calculate final weighted score
    const finalScore = cvssComponent + kevComponent + criticalityComponent;
    
    cve.organizationalRiskScore = parseFloat(finalScore.toFixed(1));
    cve.riskFactors = {
        ...cve.riskFactors,
        assetCriticality: {
            assetName: criticalAsset,
            score: maxCriticalityScore
        }
    };
    
    return cve;
}

export async function GET(request: Request) {
    if (!API_KEY) {
        return new NextResponse(JSON.stringify({ message: 'NVD API key is not configured on the server.' }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }

    try {
        const { searchParams } = new URL(request.url);
        
        // Build the URL for the NVD API request
        const nvdApiUrl = new URL(NVD_API_URL);
        searchParams.forEach((value, key) => {
            // Use 'pubStartDate' and 'pubEndDate' from the client if they exist
            if (key === 'pubStartDate' || key === 'pubEndDate') {
                 nvdApiUrl.searchParams.append(key, value);
            } else if (key !== 'startDate' && key !== 'endDate') { // legacy params to ignore
                 nvdApiUrl.searchParams.append(key, value);
            }
        });
        
        // If no date range is provided by the client, default to the last 90 days
        if (!nvdApiUrl.searchParams.has('pubStartDate') && !searchParams.has('startDate')) {
            const now = new Date();
            const ninetyDaysAgo = subDays(now, 90);
            nvdApiUrl.searchParams.append('pubStartDate', format(ninetyDaysAgo, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"));
            nvdApiUrl.searchParams.append('pubEndDate', format(now, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"));
        }


        // Ensure there's a default limit if no params are sent
        if (!nvdApiUrl.searchParams.has('resultsPerPage')) {
            nvdApiUrl.searchParams.append('resultsPerPage', '100');
        }

        const [nvdResponse, cisaKevSet] = await Promise.all([
            fetch(nvdApiUrl.toString(), { headers: { 'apiKey': API_KEY } }),
            getCisaKevCatalog()
        ]);

        if (!nvdResponse.ok) {
            const errorBody = await nvdResponse.text();
            console.error("[NVD_API_ERROR]", nvdResponse.status, errorBody);
            return new NextResponse(JSON.stringify({ message: 'Failed to fetch data from NVD API.', details: errorBody }), { status: nvdResponse.status, headers: { 'Content-Type': 'application/json' }});
        }
        
        const data = await nvdResponse.json();
        const nvdCves = data.vulnerabilities || [];
        
        let cves = nvdCves
            .map((v: any) => transformNvdToCve(v))
            .filter((cve: CVE | null): cve is CVE => cve !== null)
            .map((cve: CVE) => {
                cve.riskFactors = { cisaKev: cisaKevSet.has(cve.id) };
                return calculateOrganizationalRisk(cve);
            });
        
        return NextResponse.json({
            cves,
            total: data.totalResults || cves.length,
        });

    } catch (error) {
        console.error("[API_NVD_ROUTE_ERROR]", error);
        return new NextResponse(JSON.stringify({ message: 'An internal server error occurred.', error: (error as Error).message }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }
}

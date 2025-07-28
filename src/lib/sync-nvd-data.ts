
import { getDb } from './firebase-admin';
import { CVE } from '../types/cve';
import 'dotenv/config';

const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const API_KEY = process.env.NVD_API_KEY;
const RESULTS_PER_PAGE = 2000;
const TOTAL_CVES_TO_FETCH = 4000; // Fetch a good amount of recent data

if (!API_KEY) {
    console.error("NVD_API_KEY is not set in your .env file.");
    process.exit(1);
}

const db = getDb();
const cvesCollection = db.collection('cves');

// Helper to delay execution
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchCvesFromNvd(startIndex: number): Promise<any[]> {
    const url = `${NVD_API_URL}?resultsPerPage=${RESULTS_PER_PAGE}&startIndex=${startIndex}`;
    console.log(`Fetching CVEs from: ${url}`);
    
    try {
        const response = await fetch(url, {
            headers: { 'apiKey': API_KEY }
        });

        if (!response.ok) {
            // NVD API has rate limits, this is a common status code
            if (response.status === 403) {
                 console.error(`Request rejected by NVD API. Status: ${response.status}. This is likely due to rate limiting.`);
                 return [];
            }
            throw new Error(`NVD API responded with status: ${response.status}`);
        }

        const data = await response.json();
        return data.vulnerabilities || [];
    } catch (error) {
        console.error(`Error fetching from NVD API:`, error);
        return [];
    }
}

function transformNvdToCve(nvdCve: any): CVE | null {
    try {
        const { cve } = nvdCve;
        if (!cve) return null;

        const cvssV31 = cve.metrics?.cvssMetricV31?.[0];
        if (!cvssV31) return null; // Skip if no CVSS v3.1 data

        const cweId = cve.weaknesses?.[0]?.description?.[0]?.value || 'N/A';
        const affectedProducts = cve.configurations?.[0]?.nodes?.[0]?.cpeMatch?.[0]?.criteria || 'N/A';

        return {
            id: cve.id,
            description: cve.descriptions.find((d: any) => d.lang === 'en')?.value || '',
            cvssScore: cvssV31.cvssData.baseScore,
            severity: cvssV31.cvssData.baseSeverity,
            publishedDate: cve.published,
            affectedProducts: [affectedProducts],
            cweId: cweId,
            references: cve.references.map((r: any) => r.url),
        };
    } catch (error) {
        console.error(`Error transforming CVE with id ${nvdCve.cve?.id}:`, error);
        return null;
    }
}

async function syncNvdData() {
    console.log("Starting CVE data synchronization...");

    let totalFetched = 0;
    let totalWritten = 0;

    for (let startIndex = 0; startIndex < TOTAL_CVES_TO_FETCH; startIndex += RESULTS_PER_PAGE) {
        const nvdCves = await fetchCvesFromNvd(startIndex);
        totalFetched += nvdCves.length;

        if (nvdCves.length === 0) {
            console.log("No more CVEs to fetch from NVD.");
            break;
        }

        const batch = db.batch();
        
        for (const nvdCve of nvdCves) {
            const cve = transformNvdToCve(nvdCve);
            if (cve) {
                const docRef = cvesCollection.doc(cve.id);
                batch.set(docRef, cve);
                totalWritten++;
            }
        }

        try {
            await batch.commit();
            console.log(`Successfully wrote ${nvdCves.length} CVEs to Firestore from start index ${startIndex}.`);
        } catch (error) {
            console.error("Error committing batch to Firestore:", error);
        }
        
        // NVD has strict rate limits. A 6-second delay is recommended between requests.
        await delay(6000);
    }

    console.log(`\nSynchronization Complete!`);
    console.log(`Total CVEs fetched from NVD: ${totalFetched}`);
    console.log(`Total CVEs written to Firestore: ${totalWritten}`);
}

syncNvdData().catch(error => {
    console.error("An unexpected error occurred during the sync process:", error);
});

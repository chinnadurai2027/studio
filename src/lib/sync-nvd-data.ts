
import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { getDb } from './firebase-admin';
import { CVE } from '../types/cve';

const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const API_KEY = process.env.NVD_API_KEY;
const RESULTS_PER_PAGE = 200; // Keep it smaller to avoid timeouts
const TOTAL_CVES_TO_FETCH = 1000; // Fetch a good amount of recent data
const REQUEST_DELAY_MS = 6000; // 6 seconds between requests to respect rate limits

function log(message: string) {
    console.log(`[SYNC-NVD-DATA] ${new Date().toISOString()}: ${message}`);
}

async function main() {
    log("Starting CVE data synchronization...");

    if (!API_KEY) {
        log("ERROR: NVD_API_KEY is not set in your .env file. Please add it and try again.");
        process.exit(1);
    }
    log("NVD_API_KEY found.");

    const db = getDb();
    if (!db) {
        log("ERROR: Firestore database is not initialized. Check your service-account.json file and Firebase Admin setup.");
        process.exit(1);
    }
    log("Firestore database connection successful.");
    const cvesCollection = db.collection('cves');

    let totalFetched = 0;
    let totalWritten = 0;
    let totalSkipped = 0;

    for (let startIndex = 0; startIndex < TOTAL_CVES_TO_FETCH; startIndex += RESULTS_PER_PAGE) {
        log(`Fetching page starting at index ${startIndex}...`);
        
        const url = `${NVD_API_URL}?resultsPerPage=${RESULTS_PER_PAGE}&startIndex=${startIndex}`;
        let nvdCves;

        try {
            const response = await fetch(url, { headers: { 'apiKey': API_KEY } });
            if (!response.ok) {
                log(`ERROR: NVD API responded with status: ${response.status} ${response.statusText}`);
                if (response.status === 403) {
                    log("A 403 status suggests a problem with your API key or rate limiting. Please check your key and wait before trying again.");
                }
                await delay(REQUEST_DELAY_MS); // Wait before next attempt
                continue;
            }
            const data = await response.json();
            nvdCves = data.vulnerabilities || [];
            totalFetched += nvdCves.length;
            log(`Successfully fetched ${nvdCves.length} CVEs from NVD.`);
        } catch (error) {
            log(`ERROR: Failed to fetch from NVD API: ${error instanceof Error ? error.message : String(error)}`);
            await delay(REQUEST_DELAY_MS); // Wait before next attempt
            continue;
        }

        if (nvdCves.length === 0) {
            log("No more CVEs to fetch from NVD in this batch.");
            break;
        }

        const batch = db.batch();
        let cvesInBatch = 0;

        for (const nvdCve of nvdCves) {
            const cve = transformNvdToCve(nvdCve);
            if (cve) {
                const docRef = cvesCollection.doc(cve.id);
                batch.set(docRef, cve, { merge: true });
                cvesInBatch++;
            } else {
                totalSkipped++;
            }
        }

        if (cvesInBatch > 0) {
            try {
                await batch.commit();
                totalWritten += cvesInBatch;
                log(`Successfully wrote batch of ${cvesInBatch} CVEs to Firestore.`);
            } catch (error) {
                log(`ERROR: Error committing batch to Firestore: ${error instanceof Error ? error.message : String(error)}`);
            }
        }

        log(`Pausing for ${REQUEST_DELAY_MS / 1000} seconds to respect NVD rate limits...`);
        await delay(REQUEST_DELAY_MS);
    }

    log("\n----- Synchronization Complete! -----");
    log(`Total CVEs fetched from NVD: ${totalFetched}`);
    log(`Total CVEs written/updated in Firestore: ${totalWritten}`);
    log(`Total CVEs skipped (no valid data): ${totalSkipped}`);
    log(`You can now view the data in your application.`);
}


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
                                // A more readable product name from the CPE string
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
        log(`Error transforming CVE with id ${nvdCve.cve?.id}: ${error instanceof Error ? error.message : String(error)}`);
        return null;
    }
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

main().catch(error => {
    log(`FATAL: An unexpected error occurred during the sync process: ${error}`);
    process.exit(1);
});

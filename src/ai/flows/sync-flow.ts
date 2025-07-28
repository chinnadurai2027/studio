
'use server';

/**
 * @fileOverview An AI flow to synchronize CVE data from the NVD to Firestore.
 *
 * - syncNvdData - A function that triggers the data synchronization process.
 * - SyncOutput - The return type for the syncNvdData function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getDb } from '@/lib/firebase-admin';
import { CVE } from '@/types/cve';

const SyncOutputSchema = z.object({
  status: z.string(),
  totalFetched: z.number(),
  totalWritten: z.number(),
  totalSkipped: z.number(),
  error: z.optional(z.string()),
});
export type SyncOutput = z.infer<typeof SyncOutputSchema>;

const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const API_KEY = process.env.NVD_API_KEY;
const RESULTS_PER_PAGE = 200;
const TOTAL_CVES_TO_FETCH = 1000;
const REQUEST_DELAY_MS = 1000; // 1 second delay

function log(message: string) {
    console.log(`[SYNC-FLOW] ${new Date().toISOString()}: ${message}`);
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


const syncNvdDataFlow = ai.defineFlow(
  {
    name: 'syncNvdDataFlow',
    inputSchema: z.void(),
    outputSchema: SyncOutputSchema,
  },
  async () => {
    log("Starting CVE data synchronization flow...");
    
    const db = getDb();
    if (!db) {
        const errorMessage = "Firestore database is not initialized. Please ensure your `service-account.json` file is correctly set up in the project root.";
        log(`ERROR: ${errorMessage}`);
        return {
            status: "Error",
            totalFetched: 0,
            totalWritten: 0,
            totalSkipped: 0,
            error: errorMessage,
        };
    }
    
    if (!API_KEY) {
        const errorMessage = "NVD_API_KEY is not set in environment variables.";
        log(`ERROR: ${errorMessage}`);
        return {
            status: "Error",
            totalFetched: 0,
            totalWritten: 0,
            totalSkipped: 0,
            error: errorMessage,
        };
    }
    
    const cvesCollection = db.collection('cves');
    
    let totalFetched = 0;
    let totalWritten = 0;
    let totalSkipped = 0;

    for (let startIndex = 0; startIndex < TOTAL_CVES_TO_FETCH; startIndex += RESULTS_PER_PAGE) {
        log(`Fetching page starting at index ${startIndex}...`);
        
        const url = `${NVD_API_URL}?resultsPerPage=${RESULTS_PER_PAGE}&startIndex=${startIndex}`;
        
        const response = await fetch(url, { headers: { 'apiKey': API_KEY } });
        if (!response.ok) {
            log(`ERROR: NVD API responded with status: ${response.status} ${response.statusText}`);
            await delay(REQUEST_DELAY_MS);
            continue; 
        }

        const data = await response.json();
        const nvdCves = data.vulnerabilities || [];
        totalFetched += nvdCves.length;
        log(`Successfully fetched ${nvdCves.length} CVEs from NVD.`);
        
        if (nvdCves.length === 0) {
            log("No more CVEs to fetch from NVD.");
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
            await batch.commit();
            totalWritten += cvesInBatch;
            log(`Successfully wrote batch of ${cvesInBatch} CVEs to Firestore.`);
        }

        await delay(REQUEST_DELAY_MS);
    }
    
    const result = {
        status: "Synchronization Complete",
        totalFetched,
        totalWritten,
        totalSkipped,
    };
    log(JSON.stringify(result, null, 2));
    return result;
  }
);

export async function syncNvdData(): Promise<SyncOutput> {
  return syncNvdDataFlow();
}

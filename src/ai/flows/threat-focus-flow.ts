
'use server';

/**
 * @fileOverview An AI flow to generate a prioritized threat report based on a user's technology stack.
 *
 * - generateThreatFocusReport - A function that handles the threat analysis process.
 * - ThreatFocusInput - The input type for the generateThreatFocusReport function.
 * - ThreatFocusOutput - The return type for the generateThreatFocusReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { CVE } from '@/types/cve';

const ThreatFocusInputSchema = z.object({
  technologies: z.array(z.string()).describe("A list of technologies, frameworks, or products used by an organization."),
});
export type ThreatFocusInput = z.infer<typeof ThreatFocusInputSchema>;

const PrioritizedCveSchema = z.object({
  id: z.string().describe("The CVE identifier."),
  reasoning: z.string().describe("A brief explanation of why this CVE is a high priority for the given tech stack."),
  recommendation: z.string().describe("A concise, actionable recommendation for mitigation."),
});

const ThreatFocusOutputSchema = z.object({
  analysisSummary: z.string().describe("A high-level summary of the threat landscape for the specified technologies."),
  prioritizedCves: z.array(PrioritizedCveSchema).describe("An array of the top 3-5 most critical CVEs prioritized for the user's stack."),
});
export type ThreatFocusOutput = z.infer<typeof ThreatFocusOutputSchema>;

async function findRelevantCves(technologies: string[]): Promise<CVE[]> {
    if (technologies.length === 0) return [];

    // NVD API doesn't allow searching by product directly.
    // We will fetch recent CVEs and filter them.
    // This is a limitation of the live API model vs. a synced database.
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=500`;
    
    const response = await fetch(url, { headers: { 'apiKey': process.env.NVD_API_KEY! } });
    if (!response.ok) {
        throw new Error('Failed to fetch data from NVD API.');
    }
    const data = await response.json();
    const allCves = (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];

    const lowerCaseTech = technologies.map(t => t.toLowerCase());

    return allCves.filter(cve => 
        cve.affectedProducts.some(p => 
            lowerCaseTech.some(tech => p.toLowerCase().includes(tech))
        )
    );
}

// Duplicating this helper here to avoid circular dependencies and keep flow self-contained.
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
                                } catch (e) { /* ignore */ }
                            }
                        }
                    }
                 }
             }
        }
        if (affectedProducts.length === 0) affectedProducts.push("N/A");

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
        return null;
    }
}


const threatFocusPrompt = ai.definePrompt({
  name: 'threatFocusPrompt',
  input: { schema: z.object({ techStack: z.string(), cveData: z.string() }) },
  output: { schema: ThreatFocusOutputSchema },
  prompt: `
    You are a world-class cybersecurity threat analyst. Your task is to provide a prioritized threat intelligence report for a user based on their technology stack.

    The user's technology stack is: {{techStack}}

    Here is a list of relevant CVEs that may affect them, in stringified JSON format. Your job is to analyze these CVEs and determine which ones pose the most immediate and significant risk. Do not just pick the ones with the highest CVSS score; consider the context. For example, a vulnerability in a core framework like Node.js or a widely used database is likely more critical than a vulnerability in a niche utility.

    Based on your analysis, provide:
    1.  An "analysisSummary": A brief, high-level overview of the current threat landscape for their specific technologies. Mention any notable patterns or areas of concern.
    2.  A list of "prioritizedCves": Identify the top 3-5 most critical vulnerabilities that this organization should address immediately. For each CVE, provide the 'id', a concise 'reasoning' for its high priority (e.g., "This targets a core framework in your stack and is being actively exploited"), and a short, actionable 'recommendation' (e.g., "Upgrade to version X.Y.Z immediately.").

    Relevant CVE Data:
    {{{cveData}}}
  `,
});

const generateThreatFocusFlow = ai.defineFlow(
  {
    name: 'generateThreatFocusFlow',
    inputSchema: ThreatFocusInputSchema,
    outputSchema: ThreatFocusOutputSchema,
  },
  async (input) => {
    const relevantCves = await findRelevantCves(input.technologies);

    if (relevantCves.length === 0) {
      return {
        analysisSummary: "No specific, high-priority threats were identified for your technology stack based on the available data. It's recommended to continue monitoring and practicing good security hygiene.",
        prioritizedCves: [],
      };
    }

    const cveDataString = JSON.stringify(relevantCves.map(cve => ({
        id: cve.id,
        severity: cve.severity,
        cvssScore: cve.cvssScore,
        description: cve.description,
        affectedProducts: cve.affectedProducts,
    })), null, 2);

    const { output } = await threatFocusPrompt({
        techStack: input.technologies.join(', '),
        cveData: cveDataString,
    });
    
    return output!;
  }
);

export async function generateThreatFocusReport(input: ThreatFocusInput): Promise<ThreatFocusOutput> {
  return generateThreatFocusFlow(input);
}

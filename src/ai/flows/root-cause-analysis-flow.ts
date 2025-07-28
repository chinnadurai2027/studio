
'use server';

/**
 * @fileOverview An AI flow to perform a root cause analysis on a Common Weakness Enumeration (CWE).
 *
 * - generateCweAnalysis - Triggers the analysis for a given CWE.
 * - CweAnalysisInput - Input type for the analysis function.
 * - CweAnalysisOutput - Return type for the analysis function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { CVE } from '@/types/cve';

const CweAnalysisInputSchema = z.object({
  cweId: z.string().describe("The Common Weakness Enumeration ID, e.g., 'CWE-89'."),
});
export type CweAnalysisInput = z.infer<typeof CweAnalysisInputSchema>;

const CommonPatternSchema = z.object({
    pattern: z.string().describe("A specific, recurring pattern observed in the data (e.g., 'Occurs frequently in authentication modules')."),
    exampleCves: z.array(z.string()).describe("A list of 1-2 CVE IDs that exemplify this pattern."),
});

const SusceptibleProductSchema = z.object({
    productName: z.string().describe("The name of the product that appears to be particularly susceptible."),
    reasoning: z.string().describe("A brief explanation for why this product is considered susceptible, based on the CVE data."),
});

const CweAnalysisOutputSchema = z.object({
  fundamentalCause: z.string().describe("A detailed explanation of the weakness's root cause from a technical perspective."),
  commonPatterns: z.array(CommonPatternSchema).describe("A list of common patterns or trends observed across all CVEs with this CWE."),
  susceptibleProducts: z.array(SusceptibleProductSchema).describe("A list of products that frequently exhibit this type of vulnerability."),
  strategicRecommendation: z.string().describe("A high-level, strategic recommendation for an organization to mitigate this class of weakness."),
});
export type CweAnalysisOutput = z.infer<typeof CweAnalysisOutputSchema>;


const cweAnalysisPrompt = ai.definePrompt({
  name: 'cweAnalysisPrompt',
  input: { schema: z.object({ cweId: z.string(), cveData: z.string() }) },
  output: { schema: CweAnalysisOutputSchema },
  prompt: `
    You are a principal security researcher and a specialist in software architecture and vulnerability root cause analysis.
    Your task is to analyze a dataset of vulnerabilities (CVEs) that all share the same Common Weakness Enumeration (CWE) ID: {{cweId}}.

    Your goal is to move beyond a single vulnerability and provide a deep, strategic analysis of the weakness itself.
    Analyze the provided CVE data and generate a comprehensive report with the following sections:

    1.  **fundamentalCause**: Explain the root cause of this weakness in detail. Go beyond a simple definition. For example, for 'CWE-22' (Path Traversal), explain how it happens when user-supplied input is used to construct file paths without proper validation, allowing access to restricted directories.
    2.  **commonPatterns**: Based on the data, identify 2-3 recurring patterns. For each pattern, provide a short description and cite 1-2 example CVE IDs. A pattern could be a specific technology (e.g., "often found in Apache Struts plugins"), a feature type (e.g., "frequently occurs in file upload functions"), or an impact (e.g., "commonly leads to remote code execution").
    3.  **susceptibleProducts**: Identify the top 2-3 products from the dataset that appear most susceptible to this CWE. For each product, provide a brief 'reasoning' based on the frequency and severity of related CVEs.
    4.  **strategicRecommendation**: Provide a high-level, actionable recommendation for an organization. This should be a strategic control, not a specific code fix. For example, for 'CWE-79' (XSS), you might recommend implementing a Content Security Policy (CSP) across all web applications and adopting a modern frontend framework with auto-escaping features.

    Do not simply list the CVEs. Synthesize the information to produce genuine insights.

    CVE Data for {{cweId}}:
    {{{cveData}}}
  `,
});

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


const generateCweAnalysisFlow = ai.defineFlow(
  {
    name: 'generateCweAnalysisFlow',
    inputSchema: CweAnalysisInputSchema,
    outputSchema: CweAnalysisOutputSchema,
  },
  async ({ cweId }) => {
    // NVD API doesn't support filtering by CWE directly in a single call.
    // Fetch a broad set of recent vulnerabilities and then filter.
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=1000`;
    const response = await fetch(url, { headers: { 'apiKey': process.env.NVD_API_KEY! }});
    if (!response.ok) {
        throw new Error(`Failed to fetch CVE data from NVD for CWE analysis.`);
    }

    const data = await response.json();
    const allCves = (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];
    const relevantCves = allCves.filter(cve => cve.cweId === cweId);

    if (relevantCves.length === 0) {
        throw new Error(`No CVE data found for CWE ${cweId} in the last 1000 entries from NVD.`);
    }

    const cveDataString = JSON.stringify(relevantCves.map(cve => ({
        id: cve.id,
        severity: cve.severity,
        cvssScore: cve.cvssScore,
        description: cve.description,
        affectedProducts: cve.affectedProducts,
    })), null, 2);

    const { output } = await cweAnalysisPrompt({
      cweId,
      cveData: cveDataString,
    });
    
    return output!;
  }
);

export async function generateCweAnalysis(input: CweAnalysisInput): Promise<CweAnalysisOutput> {
  return generateCweAnalysisFlow(input);
}

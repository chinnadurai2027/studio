
'use server';

/**
 * @fileOverview An AI flow to analyze historical CVE data and predict future trends.
 *
 * - generatePredictiveAnalysis - A function that triggers the trend analysis.
 * - PredictiveAnalysisOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { CVE } from '@/types/cve';

const EmergingThreatSchema = z.object({
  technology: z.string().describe("The specific technology, product category, or programming language predicted to be a threat vector."),
  reasoning: z.string().describe("A detailed explanation for why this area is considered an emerging threat, based on data patterns."),
});

const CweHotspotSchema = z.object({
    cweId: z.string().describe("The Common Weakness Enumeration ID (e.g., 'CWE-79')."),
    explanation: z.string().describe("An analysis of why this specific type of vulnerability is trending, referencing data points."),
});

const PredictiveAnalysisOutputSchema = z.object({
  overallOutlook: z.string().describe("A brief, high-level narrative (2-3 sentences) summarizing the security outlook for the next 6-12 months based on the data."),
  emergingThreats: z.array(EmergingThreatSchema).describe("A list of 2-3 product categories or technologies that are likely to see an increase in vulnerabilities."),
  cweHotspots: z.array(CweHotspotSchema).describe("A list of 2-3 CWEs that are becoming more prevalent or are predicted to be hotspots."),
});
export type PredictiveAnalysisOutput = z.infer<typeof PredictiveAnalysisOutputSchema>;


const predictiveAnalysisPrompt = ai.definePrompt({
  name: 'predictiveAnalysisPrompt',
  input: { schema: z.object({ cveData: z.string() }) },
  output: { schema: PredictiveAnalysisOutputSchema },
  prompt: `
    You are a world-class cybersecurity futurist and data analyst. Your task is to analyze a provided dataset of historical Common Vulnerabilities and Exposures (CVEs) to forecast future trends. Do not just summarize the past; your goal is to predict the future based on the patterns you identify.

    Analyze the provided CVE data, paying attention to the frequency of vulnerabilities in certain products, the rise of specific vulnerability types (CWEs), and shifts in severity over time.

    Based on your analysis of the data, provide a predictive report with the following structure:
    1.  "overallOutlook": A concise, high-level narrative summarizing the security landscape for the next 6-12 months. What is the general feeling... are things getting more complex? Is a specific area cooling down?
    2.  "emergingThreats": Identify the top 2-3 technologies or product categories that you predict will be the next major hotspots for vulnerabilities. For each, provide a strong "reasoning" based on the data. For instance, if you see a gradual increase in vulnerabilities for a new framework, you can extrapolate that trend.
    3.  "cweHotspots": Pinpoint the top 2-3 Common Weakness Enumerations (CWEs) that are likely to be most prevalent in upcoming disclosures. For each, provide an "explanation" for your prediction. For example, "The increasing complexity of web applications, as seen by the CVEs for Product X and Y, suggests that CWE-79 (Cross-site Scripting) will remain a dominant and growing problem."

    Do not mention the current date. Your analysis should be predictive.

    Historical CVE Data:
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


const generatePredictiveAnalysisFlow = ai.defineFlow(
  {
    name: 'generatePredictiveAnalysisFlow',
    inputSchema: z.object({ cveData: z.string() }),
    outputSchema: PredictiveAnalysisOutputSchema,
  },
  async ({ cveData }) => {
    const { output } = await predictiveAnalysisPrompt({
        cveData: cveData,
    });
    
    return output!;
  }
);

export async function generatePredictiveAnalysis(): Promise<PredictiveAnalysisOutput> {
  const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=500`;
  const response = await fetch(url, { headers: { 'apiKey': process.env.NVD_API_KEY! } });
  if (!response.ok) {
      throw new Error('Failed to fetch historical data from NVD for analysis.');
  }

  const data = await response.json();
  const historicalCves = (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];

  if (historicalCves.length < 10) { // Not enough data for a meaningful analysis
    return {
      overallOutlook: "Insufficient data for a reliable predictive analysis. The NVD API returned too few results.",
      emergingThreats: [],
      cweHotspots: [],
    }
  }

  const cveDataString = JSON.stringify(historicalCves.map(cve => ({
      id: cve.id,
      severity: cve.severity,
      cweId: cve.cweId,
      publishedDate: cve.publishedDate,
      affectedProducts: cve.affectedProducts,
  })), null, 2);

  return generatePredictiveAnalysisFlow({cveData: cveDataString});
}

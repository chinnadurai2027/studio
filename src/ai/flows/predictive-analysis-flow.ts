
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
import { transformNvdToCve } from '@/lib/utils';
import "dotenv/config";
import { googleAI } from '@genkit-ai/googleai';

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
  error: z.string().optional(),
});
export type PredictiveAnalysisOutput = z.infer<typeof PredictiveAnalysisOutputSchema>;


const predictiveAnalysisPrompt = ai.definePrompt({
  name: 'predictiveAnalysisPrompt',
  model: googleAI.model('gemini-1.5-flash-latest'),
  input: { schema: z.object({ analysisData: z.string() }) },
  output: { schema: PredictiveAnalysisOutputSchema },
  prompt: `
    You are a world-class cybersecurity futurist and data analyst. Your task is to analyze a provided dataset of historical Common Vulnerabilities and Exposures (CVEs) to forecast future trends. Do not just summarize the past; your goal is to predict the future based on the patterns you identify and to explain your reasoning clearly.

    The data provided is a summary of the last 2000 CVEs, with counts of how many times each product and each weakness (CWE) appeared.
    Analyze this summarized data, paying attention to the frequency of vulnerabilities in certain products and the rise of specific vulnerability types (CWEs).

    Based on your analysis of the summary data, provide a predictive report with the following structure:
    1.  "overallOutlook": A concise, high-level narrative summarizing the security landscape for the next 6-12 months. What is the general feeling... are things getting more complex? Is a specific area cooling down?
    2.  "emergingThreats": Identify the top 2-3 technologies or product categories that you predict will be the next major hotspots for vulnerabilities. For each, provide a strong "reasoning" explaining *why* you are making this prediction based on the data. For instance, "I predict an increase in vulnerabilities for IoT devices because the data shows a high count of CVEs related to embedded systems."
    3.  "cweHotspots": Pinpoint the top 2-3 Common Weakness Enumerations (CWEs) that are likely to be most prevalent in upcoming disclosures. For each, provide a detailed "explanation" for your prediction. For example, "The high frequency of CWE-79 in the data suggests that Cross-site Scripting will remain a dominant and growing problem because..."

    Do not mention the current date. Your analysis must be predictive and explainable.

    Historical CVE Data Summary:
    {{{analysisData}}}
  `,
});

const generatePredictiveAnalysisFlow = ai.defineFlow(
  {
    name: 'generatePredictiveAnalysisFlow',
    inputSchema: z.object({ analysisData: z.string() }),
    outputSchema: PredictiveAnalysisOutputSchema,
  },
  async ({ analysisData }) => {
    try {
        const { output } = await predictiveAnalysisPrompt({
            analysisData: analysisData,
        });
        if (!output) {
            throw new Error("AI did not return a valid output.");
        }
        return output;
    } catch (error) {
        console.error("AI Predictive Analysis failed:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { error: `An unexpected AI error occurred during predictive analysis: ${errorMessage}`, overallOutlook: '', emergingThreats: [], cweHotspots: [] };
    }
  }
);

export async function generatePredictiveAnalysis(): Promise<PredictiveAnalysisOutput> {
  const NVD_API_KEY = process.env.NVD_API_KEY;
  if (!NVD_API_KEY) {
      return { error: 'NVD API key is not configured.', overallOutlook: '', emergingThreats: [], cweHotspots: [] };
  }
  
  try {
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=2000`;
    const response = await fetch(url, { headers: { 'apiKey': NVD_API_KEY } });
    if (!response.ok) {
        return { error: `Failed to fetch historical data from NVD. Status: ${response.status}`, overallOutlook: '', emergingThreats: [], cweHotspots: [] };
    }

    const data = await response.json();
    const historicalCves = (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];

    if (historicalCves.length < 50) { // Require a reasonable amount of data for analysis
      return {
        overallOutlook: "Insufficient data for a reliable predictive analysis. The NVD API returned too few recent results for a meaningful forecast.",
        emergingThreats: [],
        cweHotspots: [],
      }
    }

    // Pre-process the data to create a summary instead of sending the raw data.
    const productCounts: Record<string, number> = {};
    const cweCounts: Record<string, number> = {};

    for (const cve of historicalCves) {
        if (cve.cweId && cve.cweId !== 'N/A') {
            cweCounts[cve.cweId] = (cweCounts[cve.cweId] || 0) + 1;
        }
        for (const product of cve.affectedProducts) {
            if (product !== 'N/A') {
              productCounts[product] = (productCounts[product] || 0) + 1;
            }
        }
    }
    
    const analysisData = {
      totalCves: historicalCves.length,
      productVulnerabilityCounts: productCounts,
      cweCounts: cweCounts,
    };

    const analysisDataString = JSON.stringify(analysisData, null, 2);


    return generatePredictiveAnalysisFlow({analysisData: analysisDataString});
  } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return { error: `Failed to fetch or process data for predictive analysis: ${errorMessage}`, overallOutlook: '', emergingThreats: [], cweHotspots: [] };
  }
}


'use server';

/**
 * @fileOverview An AI flow to generate a summary report for CVEs in a given date range.
 *
 * - generateReport - A function that handles the report generation process.
 * - GenerateReportInput - The input type for the generateReport function.
 * - GenerateReportOutput - The return type for the generateReport function.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/googleai';
import { z } from 'zod';
import { CVE } from '@/types/cve';
import { format, parseISO } from 'date-fns';
import { transformNvdToCve } from '@/lib/utils';
import "dotenv/config";

const GenerateReportInputSchema = z.object({
  startDate: z.string().describe("The start date for the report in 'yyyy-MM-dd' format."),
  endDate: z.string().describe("The end date for the report in 'yyyy-MM-dd' format."),
});
export type GenerateReportInput = z.infer<typeof GenerateReportInputSchema>;

const GenerateReportOutputSchema = z.object({
  executiveSummary: z.string().describe("A high-level executive summary of the vulnerability landscape during the specified period."),
  keyFindings: z.array(z.string()).describe("A list of key findings, highlighting the most critical vulnerabilities or trends."),
  error: z.string().optional(),
});
export type GenerateReportOutput = z.infer<typeof GenerateReportOutputSchema>;

async function getCvesForDateRange(startDate: string, endDate: string): Promise<CVE[] | {error: string}> {
    const NVD_API_KEY = process.env.NVD_API_KEY;
    if (!NVD_API_KEY) {
        return { error: 'NVD API key is not configured.' };
    }
    
    try {
        const pubStartDate = new Date(startDate + 'T00:00:00.000Z').toISOString();
        const pubEndDate = new Date(endDate + 'T23:59:59.999Z').toISOString();
        const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?pubStartDate=${pubStartDate}&pubEndDate=${pubEndDate}&resultsPerPage=2000`;
        
        const response = await fetch(url, { headers: { 'apiKey': NVD_API_KEY } });
        if (!response.ok) {
            return { error: `Failed to fetch data from NVD API. Status: ${response.status}` };
        }
        const data = await response.json();
        return (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { error: `An unexpected error occurred while fetching CVE data: ${errorMessage}` };
    }
}

const reportPrompt = ai.definePrompt({
  name: 'generateReportPrompt',
  model: googleAI.model('gemini-1.5-flash-latest'),
  input: { schema: z.object({ cveData: z.string(), startDate: z.string(), endDate: z.string() }) },
  output: { schema: GenerateReportOutputSchema },
  prompt: `
    You are a cybersecurity analyst tasked with creating a vulnerability report.
    Analyze the following list of CVEs reported between {{startDate}} and {{endDate}}.
    The data is provided in a stringified JSON format.

    Based on the data, provide:
    1.  An "executiveSummary": A concise, high-level overview for leadership. It should summarize the overall threat level, mention the total number of CVEs, and point out any significant clusters of critical vulnerabilities.
    2.  A list of "keyFindings": Bullet points that highlight the most important details. This should include the top 3-5 most severe CVEs (mentioning their ID and a brief description of their impact), and any noticeable trends (e.g., a specific product being repeatedly targeted, or a common type of weakness (CWE)).

    CVE Data:
    {{{cveData}}}
  `,
});

const generateReportFlow = ai.defineFlow(
  {
    name: 'generateReportFlow',
    inputSchema: GenerateReportInputSchema,
    outputSchema: GenerateReportOutputSchema,
  },
  async (input) => {
    try {
        const cvesResult = await getCvesForDateRange(input.startDate, input.endDate);

        if ('error' in cvesResult) {
            return { error: cvesResult.error, executiveSummary: '', keyFindings: [] };
        }
        const cves = cvesResult;

        if (cves.length === 0) {
          return {
              executiveSummary: "No new vulnerabilities were reported in the selected date range.",
              keyFindings: ["No key findings to report for this period."],
          };
        }
        
        // Convert CVE data to a string for the prompt
        const cveDataString = JSON.stringify(cves.map(cve => ({
            id: cve.id,
            severity: cve.severity,
            cvssScore: cve.cvssScore,
            description: cve.description,
            cwe: cve.cweId,
            product: cve.affectedProducts[0] || 'N/A',
        })), null, 2);

        const { output } = await reportPrompt({
            cveData: cveDataString,
            startDate: format(parseISO(input.startDate), "MMMM do, yyyy"),
            endDate: format(parseISO(input.endDate), "MMMM do, yyyy"),
        });
        
        if (!output) {
            throw new Error("AI did not return a valid output.");
        }
        return output;

    } catch (error) {
        console.error("AI Report generation failed:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { error: `An unexpected AI error occurred during report generation: ${errorMessage}`, executiveSummary: '', keyFindings: [] };
    }
  }
);

export async function generateReport(input: GenerateReportInput): Promise<GenerateReportOutput> {
  return generateReportFlow(input);
}

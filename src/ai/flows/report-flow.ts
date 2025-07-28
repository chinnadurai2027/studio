
'use server';

/**
 * @fileOverview An AI flow to generate a summary report for CVEs in a given date range.
 *
 * - generateReport - A function that handles the report generation process.
 * - GenerateReportInput - The input type for the generateReport function.
 * - GenerateReportOutput - The return type for the generateReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { CVE } from '@/types/cve';
import { format, parseISO } from 'date-fns';

const GenerateReportInputSchema = z.object({
  startDate: z.string().describe("The start date for the report in 'yyyy-MM-dd' format."),
  endDate: z.string().describe("The end date for the report in 'yyyy-MM-dd' format."),
});
export type GenerateReportInput = z.infer<typeof GenerateReportInputSchema>;

const GenerateReportOutputSchema = z.object({
  executiveSummary: z.string().describe("A high-level executive summary of the vulnerability landscape during the specified period."),
  keyFindings: z.array(z.string()).describe("A list of key findings, highlighting the most critical vulnerabilities or trends."),
});
export type GenerateReportOutput = z.infer<typeof GenerateReportOutputSchema>;

async function getCvesForDateRange(startDate: string, endDate: string): Promise<CVE[]> {
    const pubStartDate = new Date(startDate).toISOString();
    const pubEndDate = new Date(endDate + 'T23:59:59.999Z').toISOString();
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?pubStartDate=${pubStartDate}&pubEndDate=${pubEndDate}`;
    
    const response = await fetch(url, { headers: { 'apiKey': process.env.NVD_API_KEY! } });
    if (!response.ok) {
        throw new Error('Failed to fetch data from NVD API.');
    }
    const data = await response.json();
    return (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean);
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


const reportPrompt = ai.definePrompt({
  name: 'generateReportPrompt',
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
    const cves = await getCvesForDateRange(input.startDate, input.endDate);

    if (cves.length === 0) {
      return {
          executiveSummary: "No new vulnerabilities were reported in the selected date range.",
          keyFindings: ["The system is secure based on the available data for this period."],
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
    
    return output!;
  }
);

export async function generateReport(input: GenerateReportInput): Promise<GenerateReportOutput> {
  return generateReportFlow(input);
}

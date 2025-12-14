
'use server';

/**
 * @fileOverview An AI flow to analyze project dependencies from a package.json file.
 *
 * - analyzeDependencies - A function that triggers the dependency analysis.
 * - SupplyChainInput - The input type for the analyzeDependencies function.
 * - SupplyChainOutput - The return type for the analyzeDependencies function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { CVE } from '@/types/cve';
import { transformNvdToCve } from '@/lib/utils';
import "dotenv/config";
import { googleAI } from '@genkit-ai/googleai';

const SupplyChainInputSchema = z.object({
  packageJsonContent: z.string().describe("The string content of a package.json file."),
});
export type SupplyChainInput = z.infer<typeof SupplyChainInputSchema>;

const VulnerableDependencySchema = z.object({
  packageName: z.string().describe("The name of the vulnerable package."),
  version: z.string().describe("The version specified in the package.json."),
  cveId: z.string().describe("The CVE ID of the vulnerability found."),
  severity: z.string().describe("The severity of the vulnerability."),
  summary: z.string().describe("A brief summary of the vulnerability's impact."),
});

const SupplyChainOutputSchema = z.object({
  riskSummary: z.string().describe("A high-level overview of the dependency risk posture, including the number of vulnerable packages found."),
  vulnerableDependencies: z.array(VulnerableDependencySchema).describe("A list of all identified vulnerable dependencies and the specific CVE affecting them."),
  remediationPriority: z.string().describe("A brief recommendation on which packages to prioritize for updates or replacement based on risk."),
  error: z.string().optional(),
});
export type SupplyChainOutput = z.infer<typeof SupplyChainOutputSchema>;


// Helper function to find vulnerabilities in dependencies
async function findVulnerabilitiesForDependencies(dependencies: { [key: string]: string }): Promise<VulnerableDependencySchema[] | {error: string}> {
  const NVD_API_KEY = process.env.NVD_API_KEY;
  if (!NVD_API_KEY) {
      return { error: 'NVD API key is not configured.' };
  }

  const dependencyNames = Object.keys(dependencies);
  if (dependencyNames.length === 0) return [];
  
  try {
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=2000`;
    const response = await fetch(url, { headers: { 'apiKey': NVD_API_KEY } });
    if (!response.ok) {
      return {error: `Failed to fetch CVE data from NVD API. Status: ${response.status}`};
    }

    const data = await response.json();
    const allCves = (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];

    const vulnerableDeps: VulnerableDependencySchema[] = [];
    const lowerCaseDepNames = dependencyNames.map(d => d.toLowerCase());

    for (const cve of allCves) {
      for (const affectedProduct of cve.affectedProducts) {
        const lowerAffectedProduct = affectedProduct.toLowerCase();
        const matchedDepIndex = lowerCaseDepNames.findIndex(depName => lowerAffectedProduct.includes(depName));
        if (matchedDepIndex !== -1) {
          const originalDepName = dependencyNames[matchedDepIndex];
          if (!vulnerableDeps.some(v => v.packageName === originalDepName)) {
            vulnerableDeps.push({
              packageName: originalDepName,
              version: dependencies[originalDepName],
              cveId: cve.id,
              severity: cve.severity,
              summary: cve.description.substring(0, 150) + '...',
            });
          }
        }
      }
    }
    return vulnerableDeps;
  } catch(error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { error: `An unexpected error occurred while fetching vulnerabilities: ${errorMessage}` };
  }
}

const supplyChainPrompt = ai.definePrompt({
  name: 'supplyChainPrompt',
  model: googleAI.model('gemini-1.5-flash-latest'),
  input: { schema: z.object({ vulnerableDependencies: z.string() }) },
  output: { schema: SupplyChainOutputSchema },
  prompt: `
    You are a senior application security specialist conducting a dependency audit.
    You have been provided with a JSON string representing a list of vulnerable dependencies found in a project's package.json file.

    Your task is to analyze this list and provide a clear, concise, and actionable report for the development team.

    The list of vulnerable dependencies is:
    {{{vulnerableDependencies}}}

    Based on this data, generate a report with the following structure:
    1.  **riskSummary**: Start with a high-level summary. State the total number of dependencies scanned and how many were found to be vulnerable. Give a general assessment of the risk (e.g., "low", "moderate", "high", "critical").
    2.  **vulnerableDependencies**: Use the exact data provided in the input for this field. Do not modify it.
    3.  **remediationPriority**: Provide a brief, strategic recommendation. Advise which vulnerabilities should be addressed first. Prioritize based on severity (e.g., 'CRITICAL', 'HIGH') and the importance of the package (e.g., a core framework like 'React' or 'Express' is more critical than a utility library).

    Generate the response now.
  `,
});

const analyzeDependenciesFlow = ai.defineFlow(
  {
    name: 'analyzeDependenciesFlow',
    inputSchema: SupplyChainInputSchema,
    outputSchema: SupplyChainOutputSchema,
  },
  async ({ packageJsonContent }) => {
    try {
      const packageJson = JSON.parse(packageJsonContent);
      const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
      
      const vulnerableDepsResult = await findVulnerabilitiesForDependencies(dependencies);

      if ('error' in vulnerableDepsResult) {
          return { error: vulnerableDepsResult.error, riskSummary: '', vulnerableDependencies: [], remediationPriority: '' };
      }
      const vulnerableDeps = vulnerableDepsResult;


      if (vulnerableDeps.length === 0) {
        return {
          riskSummary: "Congratulations! No vulnerable dependencies were found based on the available data from recent NVD entries.",
          vulnerableDependencies: [],
          remediationPriority: "Continue to keep dependencies up to date and re-run scans periodically.",
        };
      }

      const vulnerableDepsString = JSON.stringify(vulnerableDeps, null, 2);

      const { output } = await supplyChainPrompt({ vulnerableDependencies: vulnerableDepsString });
      
      if (!output) {
        throw new Error("AI did not return a valid output.");
      }
      output.vulnerableDependencies = vulnerableDeps;

      return output;

    } catch (error) {
      if (error instanceof SyntaxError) {
        return { error: "Invalid package.json content. Please provide valid JSON.", riskSummary: '', vulnerableDependencies: [], remediationPriority: '' };
      }
      console.error("Error in supply chain flow:", error);
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred during dependency analysis.";
      return { error: errorMessage, riskSummary: '', vulnerableDependencies: [], remediationPriority: '' };
    }
  }
);

export async function analyzeDependencies(input: SupplyChainInput): Promise<SupplyChainOutput> {
  return analyzeDependenciesFlow(input);
}

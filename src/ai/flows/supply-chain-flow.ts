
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
});
export type SupplyChainOutput = z.infer<typeof SupplyChainOutputSchema>;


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


// Helper function to find vulnerabilities in dependencies
async function findVulnerabilitiesForDependencies(dependencies: { [key: string]: string }): Promise<VulnerableDependencySchema[]> {
  const dependencyNames = Object.keys(dependencies);
  if (dependencyNames.length === 0) return [];
  
  // The NVD API doesn't support bulk lookup by product name.
  // We fetch a large number of recent CVEs and filter locally. This is a workaround.
  const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=2000`;
  const response = await fetch(url, { headers: { 'apiKey': process.env.NVD_API_KEY! } });
  if (!response.ok) {
    throw new Error('Failed to fetch CVE data from NVD API for dependency scanning.');
  }

  const data = await response.json();
  const allCves = (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];

  const vulnerableDeps: VulnerableDependencySchema[] = [];
  const lowerCaseDepNames = dependencyNames.map(d => d.toLowerCase());

  for (const cve of allCves) {
    for (const affectedProduct of cve.affectedProducts) {
      const lowerAffectedProduct = affectedProduct.toLowerCase();
      // Check if any of the user's dependencies are mentioned in the affected products
      const matchedDepIndex = lowerCaseDepNames.findIndex(depName => lowerAffectedProduct.includes(depName));
      if (matchedDepIndex !== -1) {
        const originalDepName = dependencyNames[matchedDepIndex];
        // Avoid adding duplicates for the same package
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
}

const supplyChainPrompt = ai.definePrompt({
  name: 'supplyChainPrompt',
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
      
      const vulnerableDeps = await findVulnerabilitiesForDependencies(dependencies);

      if (vulnerableDeps.length === 0) {
        return {
          riskSummary: "Congratulations! No vulnerable dependencies were found based on the available data from recent NVD entries.",
          vulnerableDependencies: [],
          remediationPriority: "Continue to keep dependencies up to date and re-run scans periodically.",
        };
      }

      const vulnerableDepsString = JSON.stringify(vulnerableDeps, null, 2);

      const { output } = await supplyChainPrompt({ vulnerableDependencies: vulnerableDepsString });
      
      // Ensure the output contains the raw data we found
      output!.vulnerableDependencies = vulnerableDeps;

      return output!;

    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error("Invalid package.json content. Please provide valid JSON.");
      }
      console.error("Error in supply chain flow:", error);
      // Pass a more specific error message up to the client
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred during dependency analysis.";
      throw new Error(errorMessage);
    }
  }
);

export async function analyzeDependencies(input: SupplyChainInput): Promise<SupplyChainOutput> {
  return analyzeDependenciesFlow(input);
}

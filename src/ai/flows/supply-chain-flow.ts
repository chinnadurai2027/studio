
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
import { getDb } from '@/lib/firebase-admin';
import { collection, getDocs, query, where, limit } from 'firebase/firestore';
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

// Helper function to find vulnerabilities in dependencies
async function findVulnerabilitiesForDependencies(dependencies: { [key: string]: string }): Promise<VulnerableDependencySchema[]> {
  const db = getDb();
  if (!db) {
    throw new Error("Firestore database is not initialized. Check your service-account.json setup.");
  }

  const dependencyNames = Object.keys(dependencies);

  if (dependencyNames.length === 0) {
    return [];
  }

  // To stay within query limits, we may need to batch this if the list is very large.
  // For this app, we'll query for all dependencies that are present in the 'affectedProducts' field.
  const q = query(collection(db, 'cves'), where('affectedProducts', 'array-contains-any', dependencyNames));
  const snapshot = await getDocs(q);

  const vulnerableDeps: VulnerableDependencySchema[] = [];

  snapshot.forEach(doc => {
      const cve = { id: doc.id, ...doc.data() } as CVE;
      // Find which of our dependencies this CVE affects
      const affectedUserDeps = cve.affectedProducts.filter(product => dependencyNames.includes(product));

      for (const depName of affectedUserDeps) {
           // Avoid adding duplicates if a package has multiple CVEs in the result set
           if (!vulnerableDeps.some(v => v.packageName === depName)) {
                vulnerableDeps.push({
                    packageName: depName,
                    version: dependencies[depName],
                    cveId: cve.id,
                    severity: cve.severity,
                    summary: cve.description.substring(0, 150) + '...',
                });
           }
      }
  });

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
          riskSummary: "Congratulations! No vulnerable dependencies were found based on the available data.",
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

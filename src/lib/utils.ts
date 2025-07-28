import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { CVE } from "@/types/cve"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function transformNvdToCve(nvdCve: any): CVE | null {
    try {
        const { cve } = nvdCve;
        if (!cve) return null;

        // Use CVSS v3.1 if available, otherwise fall back to v3.0, then v2.0
        const cvssV31 = cve.metrics?.cvssMetricV31?.[0];
        const cvssV30 = cve.metrics?.cvssMetricV30?.[0];
        const cvssV2 = cve.metrics?.cvssMetricV2?.[0];

        let cvssData, severity;
        if (cvssV31) {
            cvssData = cvssV31.cvssData;
            severity = cvssV31.cvssData.baseSeverity;
        } else if (cvssV30) {
            cvssData = cvssV30.cvssData;
            severity = cvssV30.cvssData.baseSeverity;
        } else if (cvssV2) {
            cvssData = cvssV2.cvssData;
            severity = cvssV2.baseSeverity;
        } else {
            return null; // Don't include CVEs without a CVSS score.
        }

        const description = cve.descriptions.find((d: any) => d.lang === 'en')?.value || 'No description available.';
        const cweId = cve.weaknesses?.[0]?.description?.[0]?.value || 'N/A';
        
        const affectedProducts: string[] = [];
        if (cve.configurations && cve.configurations.length > 0) {
            for (const config of cve.configurations) {
                if (config.nodes && config.nodes.length > 0) {
                    for (const node of config.nodes) {
                        if (node.cpeMatch && node.cpeMatch.length > 0) {
                            for (const cpe of node.cpeMatch) {
                                try {
                                    // Example CPE: cpe:2.3:a:apache:struts:2.5.20:*:*:*:*:*:*:*
                                    const parts = cpe.criteria.split(':');
                                    if (parts.length > 4) {
                                        const vendor = parts[3].replace(/_/g, ' ');
                                        const product = parts[4].replace(/_/g, ' ');
                                        const formattedName = `${vendor.charAt(0).toUpperCase() + vendor.slice(1)} ${product.charAt(0).toUpperCase() + product.slice(1)}`;
                                        if (!affectedProducts.includes(formattedName)) {
                                            affectedProducts.push(formattedName);
                                        }
                                    }
                                } catch (e) {
                                    // ignore cpe parsing errors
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
            cvssScore: cvssData.baseScore,
            severity: severity as CVE['severity'],
            publishedDate: cve.published,
            affectedProducts: affectedProducts,
            cweId: cweId,
            references: cve.references.map((r: any) => r.url),
        };
    } catch (error) {
        console.error(`Error transforming CVE with id ${nvdCve.cve?.id}:`, error);
        return null;
    }
}

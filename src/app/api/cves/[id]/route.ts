
import { NextResponse } from 'next/server';
import { CVE } from '@/types/cve';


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
                                } catch (e) {
                                    // ignore parsing errors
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
            cvssScore: cvssV31.cvssData.baseScore,
            severity: cvssV31.cvssData.baseSeverity as CVE['severity'],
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


export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  if (!process.env.NVD_API_KEY) {
    return new NextResponse('NVD API key is not configured.', { status: 500 });
  }

  try {
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${id}`;
    const response = await fetch(url, { headers: { 'apiKey': process.env.NVD_API_KEY } });

    if (!response.ok) {
      return new NextResponse(`CVE not found or API error: ${response.statusText}`, { status: response.status });
    }

    const data = await response.json();
    if (data.vulnerabilities && data.vulnerabilities.length > 0) {
      const cve = transformNvdToCve(data.vulnerabilities[0]);
      if (cve) {
        return NextResponse.json(cve);
      }
    }
    
    return new NextResponse('CVE not found', { status: 404 });

  } catch (error) {
    console.error(`Error fetching CVE ${id} from NVD:`, error);
    return new NextResponse('Error fetching data from NVD API.', { status: 500 });
  }
}


import { NextResponse } from 'next/server';
import { CVE } from '@/types/cve';
import { transformNvdToCve } from '@/lib/utils';
import "dotenv/config";


export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const NVD_API_KEY = process.env.NVD_API_KEY;
  if (!NVD_API_KEY) {
    return new NextResponse('NVD API key is not configured.', { status: 500 });
  }

  try {
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${id}`;
    const response = await fetch(url, { headers: { 'apiKey': NVD_API_KEY } });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`[NVD_API_CVE_ID_ERROR] Status: ${response.status}`, errorBody);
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

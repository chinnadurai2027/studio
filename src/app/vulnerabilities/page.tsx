
import { CveTable } from "@/components/dashboard/cve-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { CVE } from "@/types/cve";
import { subDays, format } from 'date-fns';

async function getCves(): Promise<CVE[]> {
  const API_KEY = process.env.NVD_API_KEY;
  if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
    throw new Error('The NVD_API_KEY is missing or invalid. Please add it to your .env file to use the app.');
  }

  const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
  const CISA_KEV_URL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

  async function getCisaKevCatalog(): Promise<Set<string>> {
      try {
          const response = await fetch(CISA_KEV_URL, { next: { revalidate: 3600 } });
          if (!response.ok) return new Set();
          const data = await response.json();
          const kevSet = new Set<string>();
          if (data.vulnerabilities) {
              for (const vuln of data.vulnerabilities) {
                  kevSet.add(vuln.cveID);
              }
          }
          return kevSet;
      } catch (error) {
          console.error("[CISA_KEV_FETCH_ERROR]", error);
          return new Set();
      }
  }

  const nvdApiUrl = new URL(NVD_API_URL);
  const now = new Date();
  const ninetyDaysAgo = subDays(now, 90);
  nvdApiUrl.searchParams.append('pubStartDate', format(ninetyDaysAgo, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"));
  nvdApiUrl.searchParams.append('pubEndDate', format(now, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"));
  nvdApiUrl.searchParams.append('resultsPerPage', '1000');


  const [nvdResponse, cisaKevSet] = await Promise.all([
      fetch(nvdApiUrl.toString(), { headers: { 'apiKey': API_KEY } }),
      getCisaKevCatalog()
  ]);

  if (!nvdResponse.ok) {
      const errorBody = await nvdResponse.text();
      console.error("[NVD_API_ERROR]", nvdResponse.status, errorBody);
      throw new Error('Failed to fetch data from NVD API. The service may be temporarily unavailable or the API key may be invalid.');
  }

  const data = await nvdResponse.json();
  const nvdCves = data.vulnerabilities || [];

  const { transformNvdToCve } = await import('@/lib/utils');

  const RISK_WEIGHTS = { cvssScore: 0.4, cisaKev: 0.4, assetCriticality: 0.2 };
  const ASSET_CRITICALITY_MAP: { [key: string]: 'CRITICAL' | 'HIGH' | 'MEDIUM' } = {
    'apache': 'CRITICAL', 'microsoft': 'CRITICAL', 'linux': 'CRITICAL', 'apple': 'HIGH',
    'google': 'HIGH', 'adobe': 'HIGH', 'openssl': 'CRITICAL', 'node.js': 'HIGH', 'react': 'MEDIUM',
  };
  const CRITICALITY_SCORE_MAP = { CRITICAL: 10.0, HIGH: 8.0, MEDIUM: 5.0, LOW: 2.0 };

  function calculateOrganizationalRisk(cve: CVE): CVE {
      const isKev = cve.riskFactors?.cisaKev || false;
      let maxCriticalityScore = CRITICALITY_SCORE_MAP.LOW;
      let criticalAsset = 'Default';
      for (const product of cve.affectedProducts) {
          const lowerProduct = product.toLowerCase();
          for (const asset of Object.keys(ASSET_CRITICALITY_MAP)) {
              if (lowerProduct.includes(asset)) {
                  const assetCriticality = ASSET_CRITICALITY_MAP[asset];
                  const score = CRITICALITY_SCORE_MAP[assetCriticality];
                  if (score > maxCriticalityScore) {
                      maxCriticalityScore = score;
                      criticalAsset = `${product} (${assetCriticality})`;
                  }
              }
          }
      }
      const cvssComponent = cve.cvssScore * RISK_WEIGHTS.cvssScore;
      const kevComponent = (isKev ? 10.0 : 0) * RISK_WEIGHTS.cisaKev;
      const criticalityComponent = maxCriticalityScore * RISK_WEIGHTS.assetCriticality;
      const finalScore = cvssComponent + kevComponent + criticalityComponent;
      cve.organizationalRiskScore = parseFloat(finalScore.toFixed(1));
      cve.riskFactors = { ...cve.riskFactors, assetCriticality: { assetName: criticalAsset, score: maxCriticalityScore } };
      return cve;
  }
  
  let cves = nvdCves
    .map((v: any) => transformNvdToCve(v))
    .filter((cve: CVE | null): cve is CVE => cve !== null)
    .map((cve: CVE) => {
        cve.riskFactors = { cisaKev: cisaKevSet.has(cve.id) };
        return calculateOrganizationalRisk(cve);
    });

  return cves;
}

export default async function VulnerabilitiesPage() {
  let cves: CVE[] = [];
  let error: string | null = null;
  
  try {
    cves = await getCves();
  } catch (err) {
    error = err instanceof Error ? err.message : "An unknown error occurred.";
  }

  return (
    <div className="p-4 md:p-6">
      <div className="space-y-2 mb-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Vulnerability Feed</h1>
        <p className="text-muted-foreground">
          A real-time feed of the latest vulnerabilities from the National Vulnerability Database.
        </p>
      </div>
      {error ? (
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error Loading Vulnerabilities</AlertTitle>
            <AlertDescription>
                <p>{error}</p>
                <p className="mt-2 text-xs">Please ensure your NVD_API_KEY is correct in the .env file and that the NVD services are available.</p>
            </AlertDescription>
        </Alert>
      ) : (
        <CveTable initialCves={cves} />
      )}
    </div>
  );
}

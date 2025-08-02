
export interface CVE {
  id: string;
  description: string;
  cvssScore: number;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  publishedDate: string;
  affectedProducts: string[];
  cweId: string;
  references: string[];
  // New fields for contextual risk
  organizationalRiskScore?: number;
  riskFactors?: {
    cisaKev?: boolean;
    assetCriticality?: {
      assetName: string;
      score: number;
    }
  };
}

export interface CVEStats {
  totalThisMonth: number;
  criticalThisWeek: number;
  mostAffectedProduct: string;
  mostCommonCwe: string;
}

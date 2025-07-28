export interface CVE {
  id: string;
  description: string;
  cvssScore: number;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  publishedDate: string;
  affectedProducts: string[];
  cweId: string;
  references: string[];
}

export interface CVEStats {
  totalToday: number;
  criticalThisWeek: number;
  mostAffectedProduct: string;
  mostCommonCwe: string;
}

import type { CVE, CVEStats } from '@/types/cve';
import { subDays, formatISO } from 'date-fns';

// TEMPORARY: This file provides mock data for development until a real database is connected.
const today = new Date();

export const mockCVEs: CVE[] = [
  {
    id: 'CVE-2024-1001',
    description: 'A critical remote code execution vulnerability exists in WebServerPro version 2.1. This vulnerability allows an unauthenticated attacker to execute arbitrary code on the server by sending a specially crafted HTTP request.',
    cvssScore: 9.8,
    severity: 'CRITICAL',
    publishedDate: formatISO(subDays(today, 1)),
    affectedProducts: ['WebServerPro 2.1'],
    cweId: 'CWE-78',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2024-1001'],
  },
  {
    id: 'CVE-2024-1002',
    description: 'A cross-site scripting (XSS) vulnerability in BlogPlatform 3.0 allows remote attackers to inject arbitrary web script or HTML via the comment section.',
    cvssScore: 6.1,
    severity: 'MEDIUM',
    publishedDate: formatISO(subDays(today, 2)),
    affectedProducts: ['BlogPlatform 3.0'],
    cweId: 'CWE-79',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2024-1002'],
  },
  {
    id: 'CVE-2024-1003',
    description: 'SQL Injection vulnerability in E-Commerce Suite 1.5 allows an attacker to bypass authentication.',
    cvssScore: 8.8,
    severity: 'HIGH',
    publishedDate: formatISO(subDays(today, 5)),
    affectedProducts: ['E-Commerce Suite 1.5', 'E-Commerce Suite 1.4'],
    cweId: 'CWE-89',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2024-1003'],
  },
    {
    id: 'CVE-2023-50164',
    description: 'Apache Struts2 file upload vulnerability leading to remote code execution.',
    cvssScore: 9.8,
    severity: 'CRITICAL',
    publishedDate: '2023-12-07T00:00:00.000Z',
    affectedProducts: ['Apache Struts'],
    cweId: 'CWE-22',
    references: ['https://struts.apache.org/announce-2023#a20231207'],
  },
  {
    id: 'CVE-2023-34048',
    description: 'VMware vCenter Server contains an out-of-bounds write vulnerability in the implementation of the DCERPC protocol.',
    cvssScore: 9.8,
    severity: 'CRITICAL',
    publishedDate: '2023-10-26T00:00:00.000Z',
    affectedProducts: ['VMware vCenter Server'],
    cweId: 'CWE-787',
    references: ['https://www.vmware.com/security/advisories/VMSA-2023-0023.html'],
  },
  {
    id: 'CVE-2023-23397',
    description: 'Microsoft Outlook Elevation of Privilege Vulnerability.',
    cvssScore: 9.8,
    severity: 'CRITICAL',
    publishedDate: '2023-03-14T00:00:00.000Z',
    affectedProducts: ['Microsoft Outlook'],
    cweId: 'CWE-287',
    references: ['https://msrc.microsoft.com/update-guide/vulnerability/CVE-2023-23397'],
  },
  {
    id: 'CVE-2024-2004',
    description: 'An issue was discovered in DataBaseMagic 5. An attacker can leak sensitive information via a crafted query.',
    cvssScore: 7.5,
    severity: 'HIGH',
    publishedDate: formatISO(subDays(today, 10)),
    affectedProducts: ['DataBaseMagic 5.x'],
    cweId: 'CWE-200',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2024-2004'],
  },
  {
    id: 'CVE-2024-2005',
    description: 'Low-severity denial of service in UtilityApp 1.0. A local user can cause the application to crash.',
    cvssScore: 3.3,
    severity: 'LOW',
    publishedDate: formatISO(subDays(today, 12)),
    affectedProducts: ['UtilityApp 1.0'],
    cweId: 'CWE-400',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2024-2005'],
  },
  ...Array.from({ length: 92 }, (_, i) => {
    const score = parseFloat((Math.random() * 10).toFixed(1));
    let severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
    if (score >= 9.0) severity = 'CRITICAL';
    else if (score >= 7.0) severity = 'HIGH';
    else if (score >= 4.0) severity = 'MEDIUM';
    else if (score > 0) severity = 'LOW';
    else severity = 'NONE';
    
    return {
      id: `CVE-2024-${2010 + i}`,
      description: `A vulnerability was found in Product ${String.fromCharCode(65 + (i % 15))}. It has been classified as ${severity}.`,
      cvssScore: score,
      severity,
      publishedDate: formatISO(subDays(today, 15 + i * 2)),
      affectedProducts: [`Product ${String.fromCharCode(65 + (i % 15))} v1.${i%3}`],
      cweId: `CWE-${[78, 79, 89, 22, 400, 787, 287, 200][i % 8]}`,
      references: [`https://nvd.nist.gov/vuln/detail/CVE-2024-${2010 + i}`],
    };
  }),
];

export const mockStats: CVEStats = {
  totalToday: mockCVEs.filter(cve => new Date(cve.publishedDate).toDateString() === today.toDateString()).length,
  criticalThisWeek: mockCVEs.filter(cve => {
    const cveDate = new Date(cve.publishedDate);
    const lastWeek = subDays(today, 7);
    return cve.severity === 'CRITICAL' && cveDate >= lastWeek;
  }).length,
  mostAffectedProduct: 'WebServerPro 2.1',
  mostCommonCwe: 'CWE-78',
};


'use server';

import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { subDays, startOfDay, isSameDay } from 'date-fns';
import { CVE } from '@/types/cve';

export async function GET() {
  try {
    const cvesCollection = collection(db, 'cves');
    
    // Fetch the last 500 CVEs to perform calculations
    const allCvesQuery = query(cvesCollection, orderBy('publishedDate', 'desc'), limit(500));
    const allCvesSnapshot = await getDocs(allCvesQuery);
    const allCves: CVE[] = allCvesSnapshot.docs.map(doc => doc.data() as CVE);

    if (allCves.length === 0) {
        // Handle case where there is no data at all
        return NextResponse.json({
            totalToday: 0,
            criticalThisWeek: 0,
            mostAffectedProduct: '-',
            mostCommonCwe: '-',
        });
    }

    const now = new Date();
    const startOfThisWeek = startOfDay(subDays(now, 7));

    let totalToday = 0;
    let criticalThisWeek = 0;
    const productCounts: { [key: string]: number } = {};
    const cweCounts: { [key: string]: number } = {};

    allCves.forEach(cve => {
      const publishedDate = new Date(cve.publishedDate);

      // --- Total CVEs Today ---
      if (isSameDay(publishedDate, now)) {
        totalToday++;
      }

      // --- Critical This Week ---
      if (publishedDate >= startOfThisWeek && cve.severity === 'CRITICAL') {
        criticalThisWeek++;
      }

      // --- Product Counts ---
      if (Array.isArray(cve.affectedProducts)) {
        cve.affectedProducts.forEach(product => {
          if (product) {
            productCounts[product] = (productCounts[product] || 0) + 1;
          }
        });
      }
      
      // --- CWE Counts ---
      if (cve.cweId && typeof cve.cweId === 'string') {
        cweCounts[cve.cweId] = (cweCounts[cve.cweId] || 0) + 1;
      }
    });
    
    const mostAffectedProduct = Object.keys(productCounts).length > 0
        ? Object.keys(productCounts).reduce((a, b) => productCounts[a] > productCounts[b] ? a : b)
        : "-";
        
    const mostCommonCwe = Object.keys(cweCounts).length > 0
        ? Object.keys(cweCounts).reduce((a, b) => cweCounts[a] > cweCounts[b] ? a : b)
        : "-";

    const stats = {
      totalToday,
      criticalThisWeek,
      mostAffectedProduct,
      mostCommonCwe,
    };
    
    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching stats from Firestore:", error);
    // Ensure we always return a valid JSON response even on error
    const errorResponse = {
      message: 'Error fetching statistics data from database.',
      error: error instanceof Error ? error.message : String(error)
    };
    return new NextResponse(JSON.stringify(errorResponse), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

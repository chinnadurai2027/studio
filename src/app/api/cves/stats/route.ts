
'use server';

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/firebase-admin';
import { subDays, startOfDay, isSameDay } from 'date-fns';
import { CVE } from '@/types/cve';

export async function GET() {
  const db = getDb();
  if (!db) {
    console.warn('Database not initialized, returning default stats for /api/cves/stats.');
    return NextResponse.json({
        totalToday: 0,
        criticalThisWeek: 0,
        mostAffectedProduct: '-',
        mostCommonCwe: '-',
    });
  }
  
  try {
    const cvesCollection = db.collection('cves');
    
    // Fetch the last 500 CVEs to perform calculations
    const cvesQuery = cvesCollection.orderBy('publishedDate', 'desc').limit(500);
    const allCvesSnapshot = await cvesQuery.get();
    const allCves: CVE[] = allCvesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CVE));

    if (allCves.length === 0) {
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
      if (!cve.publishedDate) return;
      const publishedDate = new Date(cve.publishedDate);

      // Total CVEs Today
      if (isSameDay(publishedDate, now)) {
        totalToday++;
      }

      // Critical This Week
      if (publishedDate >= startOfThisWeek && cve.severity === 'CRITICAL') {
        criticalThisWeek++;
      }

      // Product Counts
      if (cve.affectedProducts && Array.isArray(cve.affectedProducts)) {
        cve.affectedProducts.forEach(product => {
          if (product && product !== 'N/A') {
            productCounts[product] = (productCounts[product] || 0) + 1;
          }
        });
      }
      
      // CWE Counts
      if (cve.cweId && cve.cweId !== 'N/A') {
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
    console.error("[API_STATS_ERROR]", error);
    const errorResponse = {
      message: 'Error fetching statistics data from database.',
      error: error instanceof Error ? error.message : String(error)
    };
    return new NextResponse(JSON.stringify(errorResponse), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

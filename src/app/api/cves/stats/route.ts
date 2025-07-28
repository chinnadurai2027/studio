
import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { subDays, startOfDay, endOfDay, formatISO } from 'date-fns';
import { CVE } from '@/types/cve';

export async function GET() {
  try {
    const cvesCollection = collection(db, 'cves');
    
    // --- Total CVEs Today ---
    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());
    const todayQuery = query(
        cvesCollection, 
        where('publishedDate', '>=', formatISO(todayStart)),
        where('publishedDate', '<=', formatISO(todayEnd))
    );
    const todaySnapshot = await getDocs(todayQuery);
    const totalToday = todaySnapshot.size;

    // --- Critical This Week ---
    const lastWeekStart = startOfDay(subDays(new Date(), 7));
    const criticalQuery = query(
      cvesCollection,
      where('publishedDate', '>=', formatISO(lastWeekStart)),
      where('severity', '==', 'CRITICAL')
    );
    const criticalSnapshot = await getDocs(criticalQuery);
    const criticalThisWeek = criticalSnapshot.size;

    // --- Most Affected Product & Most Common CWE ---
    const allCvesSnapshot = await getDocs(query(collection(db, 'cves'), limit(500)));
    const allCves: CVE[] = allCvesSnapshot.docs.map(doc => doc.data() as CVE);
    
    const productCounts: { [key: string]: number } = {};
    const cweCounts: { [key: string]: number } = {};

    allCves.forEach(cve => {
      // Count products
      if (Array.isArray(cve.affectedProducts)) {
        cve.affectedProducts.forEach(product => {
          if (product) {
            productCounts[product] = (productCounts[product] || 0) + 1;
          }
        });
      }
      
      // Count CWEs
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
    return new NextResponse('Error fetching statistics data from database.', { status: 500 });
  }
}

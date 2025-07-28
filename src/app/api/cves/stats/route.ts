
import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { subDays, startOfDay } from 'date-fns';
import { CVE } from '@/types/cve';

export async function GET() {
  try {
    const cvesCollection = collection(db, 'cves');
    const today = startOfDay(new Date());
    const lastWeek = subDays(today, 7);

    // Total CVEs Today
    const todayQuery = query(cvesCollection, where('publishedDate', '>=', today.toISOString()));
    const todaySnapshot = await getDocs(todayQuery);
    const totalToday = todaySnapshot.size;

    // Critical This Week
    const criticalQuery = query(
      cvesCollection,
      where('publishedDate', '>=', lastWeek.toISOString()),
      where('severity', '==', 'CRITICAL')
    );
    const criticalSnapshot = await getDocs(criticalQuery);
    const criticalThisWeek = criticalSnapshot.size;

    // Fetch all CVEs to calculate stats. This is NOT scalable for production but works for this prototype.
    const allCvesSnapshot = await getDocs(query(collection(db, 'cves'), limit(500)));
    const allCves: CVE[] = allCvesSnapshot.docs.map(doc => doc.data() as CVE);
    
    let mostAffectedProduct = "-";
    if (allCves.length > 0) {
        const productCounts: { [key: string]: number } = {};
        allCves.forEach(cve => {
            // Safely check if affectedProducts exists and is an array
            if (Array.isArray(cve.affectedProducts)) {
                cve.affectedProducts.forEach(product => {
                    if (product) { // Ensure product is not null or empty
                        productCounts[product] = (productCounts[product] || 0) + 1;
                    }
                });
            }
        });

        if (Object.keys(productCounts).length > 0) {
            mostAffectedProduct = Object.keys(productCounts).reduce((a, b) => productCounts[a] > productCounts[b] ? a : b);
        }
    }

    let mostCommonCwe = "-";
    if (allCves.length > 0) {
        const cweCounts: { [key: string]: number } = {};
        allCves.forEach(cve => {
            // Safely check if cweId exists
            if (cve.cweId) {
                cweCounts[cve.cweId] = (cweCounts[cve.cweId] || 0) + 1;
            }
        });

        if (Object.keys(cweCounts).length > 0) {
            mostCommonCwe = Object.keys(cweCounts).reduce((a, b) => cweCounts[a] > cweCounts[b] ? a : b);
        }
    }

    const stats = {
      totalToday,
      criticalThisWeek,
      mostAffectedProduct,
      mostCommonCwe,
    };
    
    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching stats from Firestore:", error);
    // Ensure a proper 500 response is sent on error
    return new NextResponse('Error fetching statistics data from database.', { status: 500 });
  }
}

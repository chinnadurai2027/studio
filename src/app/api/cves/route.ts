
import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, limit, orderBy, where } from 'firebase/firestore';
import { CVE } from '@/types/cve';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const pageLimit = parseInt(searchParams.get('limit') || '500', 10);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    
    const cvesCollection = collection(db, 'cves');

    let q;

    if (startDate && endDate) {
      // This query is for the reports page
      q = query(
        cvesCollection,
        where('publishedDate', '>=', startDate),
        where('publishedDate', '<=', endDate + 'T23:59:59.999Z'),
        orderBy('publishedDate', 'desc')
      );
    } else {
      // This is the main query for the dashboard and vulnerability feed
      q = query(cvesCollection, orderBy('publishedDate', 'desc'), limit(pageLimit));
    }
    
    const snapshot = await getDocs(q);
    const cves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CVE));
    
    return NextResponse.json({
      cves,
      total: cves.length,
    });
  } catch (error) {
    console.error("Error fetching CVEs from Firestore:", error);
    return new NextResponse('Error fetching data from database.', { status: 500 });
  }
}

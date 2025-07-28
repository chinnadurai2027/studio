
import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, limit, orderBy } from 'firebase/firestore';
import { CVE } from '@/types/cve';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const pageLimit = parseInt(searchParams.get('limit') || '500', 10);
    
    const cvesCollection = collection(db, 'cves');

    // Simplified query to get the latest CVEs, which is better for a dashboard context
    const q = query(cvesCollection, orderBy('publishedDate', 'desc'), limit(pageLimit));
    
    const snapshot = await getDocs(q);
    const cves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CVE));
    const total = cves.length; // In a real app, you'd want a separate count query for pagination

    return NextResponse.json({
      cves,
      total,
      page: 1,
      limit: pageLimit,
    });
  } catch (error) {
    console.error("Error fetching CVEs from Firestore:", error);
    return new NextResponse('Error fetching data from database.', { status: 500 });
  }
}

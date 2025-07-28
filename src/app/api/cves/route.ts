
import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, limit, startAfter, getCountFromServer, orderBy } from 'firebase/firestore';
import { CVE } from '@/types/cve';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('limit') || '1000', 10);
    
    const cvesCollection = collection(db, 'cves');

    // Get total count
    const countSnapshot = await getCountFromServer(cvesCollection);
    const total = countSnapshot.data().count;

    // Pagination query
    let q = query(cvesCollection, orderBy('publishedDate', 'desc'), limit(pageSize));

    if (page > 1) {
        const lastVisibleDocQuery = query(cvesCollection, orderBy('publishedDate', 'desc'), limit((page - 1) * pageSize));
        const lastVisibleDocSnapshot = await getDocs(lastVisibleDocQuery);
        const lastVisible = lastVisibleDocSnapshot.docs[lastVisibleDocSnapshot.docs.length - 1];
        if(lastVisible) {
            q = query(cvesCollection, orderBy('publishedDate', 'desc'), startAfter(lastVisible), limit(pageSize));
        }
    }

    const snapshot = await getDocs(q);
    const cves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CVE));

    return NextResponse.json({
      cves,
      total,
      page,
      limit: pageSize,
    });
  } catch (error) {
    console.error("Error fetching CVEs from Firestore:", error);
    return new NextResponse('Error fetching data from database.', { status: 500 });
  }
}


import { NextResponse } from 'next/server';
import { getDb } from '@/lib/firebase-admin';
import { CVE } from '@/types/cve';

export async function GET(request: Request) {
  const db = getDb();
  if (!db) {
    console.warn('Database not initialized, returning empty list for /api/cves.');
    return NextResponse.json({
      cves: [],
      total: 0,
    });
  }

  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> = db.collection('cves');

    if (startDate && endDate) {
      query = query
        .where('publishedDate', '>=', startDate)
        .where('publishedDate', '<=', endDate + 'T23:59:59.999Z')
        .orderBy('publishedDate', 'desc');
    } else {
        query = query.orderBy('publishedDate', 'desc').limit(500);
    }
    
    const snapshot = await query.get();
    const cves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CVE));
    
    return NextResponse.json({
      cves,
      total: cves.length,
    });
  } catch (error) {
    console.error("[API_CVES_ERROR]", error);
    return new NextResponse(JSON.stringify({ message: 'Error fetching data from database.', error: (error as Error).message }), { status: 500, headers: { 'Content-Type': 'application/json' }});
  }
}

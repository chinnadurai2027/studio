

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/firebase-admin';
import { CVE } from '@/types/cve';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const db = getDb();
  if (!db) {
    console.error('Error: Firestore database is not initialized.');
    return new NextResponse('Error: Firestore database is not initialized.', { status: 500 });
  }

  try {
    const { id } = params;
    
    const docRef = db.collection('cves').doc(id);
    const docSnap = await docRef.get();

    if (docSnap.exists) {
      const cve = { id: docSnap.id, ...docSnap.data() } as CVE;
      return NextResponse.json(cve);
    } else {
      return new NextResponse('CVE not found', { status: 404 });
    }
  } catch (error) {
    console.error(`Error fetching CVE ${params.id} from Firestore:`, error);
    return new NextResponse('Error fetching data from database.', { status: 500 });
  }
}

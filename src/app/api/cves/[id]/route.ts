
import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { CVE } from '@/types/cve';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    const docRef = doc(db, 'cves', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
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


import { NextResponse } from 'next/server';
import { fetchCves } from '@/lib/data';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const data = await fetchCves(searchParams);
        
        return NextResponse.json(data);

    } catch (error) {
        console.error("[API_NVD_ROUTE_ERROR]", error);
        const errorMessage = error instanceof Error ? error.message : 'An internal server error occurred.';
        return new NextResponse(JSON.stringify({ message: errorMessage }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }
}

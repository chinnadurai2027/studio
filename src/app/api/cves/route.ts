
import { NextResponse } from 'next/server';

// This entire API route is now deprecated as we are hitting the NVD API directly from the client/flows.
// It can be removed or left as-is, but will no longer be used.
export async function GET(request: Request) {
    return NextResponse.json({
      cves: [],
      total: 0,
      message: "This API endpoint is deprecated. Please use /api/nvd instead."
    });
}

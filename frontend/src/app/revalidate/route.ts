import { timingSafeEqual } from 'crypto';
import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { SITE_DATA_TAG } from '@/shared/api/server';

const isAllowed = (header: string | null): boolean => {
    const secret = process.env.REVALIDATE_SECRET;
    if (!secret || !header) return false;

    const expected = Buffer.from(`Bearer ${secret}`);
    const given = Buffer.from(header);
    return expected.length === given.length && timingSafeEqual(expected, given);
};

/** Called by the API after the menu, dictionary, slider or contact is changed in the admin panel */
export function POST(request: NextRequest) {
    if (!isAllowed(request.headers.get('authorization'))) {
        return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    revalidateTag(SITE_DATA_TAG);
    return NextResponse.json({ revalidated: true });
}

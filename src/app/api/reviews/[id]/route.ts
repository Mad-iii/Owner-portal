// src/app/api/reviews/[id]/route.ts  (Owner-portal)
// DELETE /api/reviews/:id  — owner deletes a review from dashboard

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function DELETE(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user?.storeId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const { count } = await prisma.review.deleteMany({ where: { id, storeId: session.user.storeId } });
    if (count === 0) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    return NextResponse.json({ success: true });
}
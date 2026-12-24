import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Orders hold addresses and phone numbers: only the signed-in store owner may
// read them, and only for their own store.
export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.storeId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email");

    if (!email) {
        return NextResponse.json({ error: "Missing params" }, { status: 400 });
    }

    const orders = await prisma.order.findMany({
        where: { storeId: session.user.storeId, customerEmail: email },
        include: { items: true },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(orders);
}
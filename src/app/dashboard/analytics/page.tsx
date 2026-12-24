import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Figures, ORDER_STATUSES, PageHeader, Panel, pkr, statusColor, statusLabel } from "@/components/ui";

export default async function AnalyticsPage() {
    const session = await auth();
    if (!session?.user?.storeId) redirect("/login");
    const storeId = session.user.storeId;

    const [totalVisits, topPages, uniqueSessions, orderStats, revenueByStatus] =
        await Promise.all([
            prisma.pageVisit.count({ where: { storeId } }),

            prisma.pageVisit.groupBy({
                by: ["page"],
                where: { storeId },
                _count: { page: true },
                orderBy: { _count: { page: "desc" } },
                take: 10,
            }),

            prisma.pageVisit.groupBy({
                by: ["sessionId"],
                where: { storeId },
            }).then(r => r.length),

            prisma.order.groupBy({
                by: ["status"],
                where: { storeId },
                _count: { id: true },
                _sum: { total: true },
            }),

            prisma.order.aggregate({
                where: { storeId, status: "DELIVERED" },
                _sum: { total: true },
                _count: { id: true },
            }),
        ]);

    const maxViews = topPages[0]?._count?.page ?? 1;

    const totalOrders = orderStats.reduce((sum, s) => sum + s._count.id, 0);
    const deliveredOrders = revenueByStatus._count.id;
    const deliveredRevenue = revenueByStatus._sum.total ?? 0;

    const orderStatusData = ORDER_STATUSES.map(status => {
        const found = orderStats.find(s => s.status === status);
        return { status, count: found?._count.id ?? 0, total: found?._sum.total ?? 0 };
    });
    const maxCount = Math.max(...orderStatusData.map(s => s.count), 1);

    return (
        <>
            <PageHeader title="Analytics">How visitors use your store, and what they order.</PageHeader>

            <div className="flex flex-col gap-5">
                <Figures items={[
                    { label: "Page views", value: totalVisits.toLocaleString() },
                    { label: "Unique sessions", value: uniqueSessions.toLocaleString() },
                    { label: "Pages tracked", value: topPages.length.toLocaleString() },
                ]} />
                <Figures items={[
                    { label: "Total orders", value: totalOrders.toLocaleString() },
                    { label: "Delivered orders", value: deliveredOrders.toLocaleString() },
                    { label: "Delivered revenue", value: pkr(deliveredRevenue) },
                ]} />

                <div className="grid gap-5 lg:grid-cols-2">
                    <Panel title="Orders by status">
                        <ul className="flex flex-col gap-4 px-5 pb-5">
                            {orderStatusData.map(({ status, count, total }) => (
                                <li key={status}>
                                    <Meter label={statusLabel(status)} value={count} max={maxCount} color={statusColor(status)} note={total > 0 ? pkr(total) : undefined} />
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel title="Top pages">
                        {topPages.length === 0 ? (
                            <p className="px-5 pb-5 text-sm text-ink-2">No visits recorded yet.</p>
                        ) : (
                            <ul className="flex flex-col gap-4 px-5 pb-5">
                                {topPages.map((p: any) => (
                                    <li key={p.page}>
                                        <Meter label={p.page} value={p._count.page} max={maxViews} color="var(--accent-fill)" />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                </div>
            </div>
        </>
    );
}

function Meter({ label, value, max, color, note }: { label: string; value: number; max: number; color: string; note?: string }) {
    return (
        <>
            <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
                <span className="min-w-0 truncate">{label}</span>
                <span className="whitespace-nowrap tabular-nums">
                    {note && <span className="mr-3 text-ink-3">{note}</span>}
                    <span className="font-semibold">{value.toLocaleString()}</span>
                </span>
            </div>
            <div className="h-2 rounded-r bg-sunken">
                <div className="h-full rounded-r" style={{ width: `${(value / max) * 100}%`, background: color }} />
            </div>
        </>
    );
}

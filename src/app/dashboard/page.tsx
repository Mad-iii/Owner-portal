"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Empty, Figures, ORDER_STATUSES, PageHeader, Panel, pkr, shortDate, StatusBadge, statusColor, statusLabel, td, th } from "@/components/ui";

interface DashboardData {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    pendingOrders: number;
    processingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    lowStockProducts: { id: string; name: string; stock: number }[];
    revenueByDay: { label: string; revenue: number }[];
    recentOrders: {
        id: string;
        orderNumber: string;
        customerName: string | null;
        total: number;
        status: string;
        createdAt: string;
    }[];
}

const textLink = "text-sm font-semibold text-accent hover:underline";

export default function DashboardPage() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/dashboard")
            .then(r => (r.ok ? r.json() : null))
            .then(setData)
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <Empty>Loading...</Empty>;
    if (!data) return <Empty>Could not load the overview. Refresh the page to try again.</Empty>;

    const byStatus: Record<string, number> = {
        PENDING: data.pendingOrders,
        PROCESSING: data.processingOrders,
        SHIPPED: data.shippedOrders,
        DELIVERED: data.deliveredOrders,
        CANCELLED: data.cancelledOrders,
    };
    const maxRevenue = Math.max(...data.revenueByDay.map(d => d.revenue), 1);
    const weekRevenue = data.revenueByDay.reduce((sum, d) => sum + d.revenue, 0);

    return (
        <>
            <PageHeader title="Overview">
                {data.pendingOrders > 0
                    ? `${data.pendingOrders} order${data.pendingOrders !== 1 ? "s" : ""} waiting for you to start.`
                    : "No orders waiting. You're all caught up."}
            </PageHeader>

            <div className="flex flex-col gap-5">
                <Panel title="Where your orders are" action={<Link href="/dashboard/orders" className={textLink}>View all</Link>}>
                    <div className="px-5 pb-5">
                        <div className="flex h-7 gap-0.5" aria-hidden="true">
                            {data.totalOrders === 0 && <span className="flex-1 rounded bg-sunken" />}
                            {ORDER_STATUSES.filter(s => byStatus[s] > 0).map(s => (
                                <span
                                    key={s}
                                    title={`${statusLabel(s)}: ${byStatus[s]}`}
                                    className="min-w-1.5 rounded"
                                    style={{ flexGrow: byStatus[s], flexBasis: 0, background: statusColor(s) }}
                                />
                            ))}
                        </div>
                        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-5">
                            {ORDER_STATUSES.map(s => (
                                <li key={s}>
                                    <Link href={`/dashboard/orders?status=${s}`} className="group block">
                                        <span className="flex items-center gap-2 text-sm text-ink-2 group-hover:text-ink group-hover:underline">
                                            <span className="size-2.5 rounded-full" style={{ background: statusColor(s) }} />
                                            {statusLabel(s)}
                                        </span>
                                        <span className="font-display text-2xl font-bold">{byStatus[s]}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </Panel>

                <Figures items={[
                    { label: "Total revenue", value: pkr(data.totalRevenue), note: "from delivered orders" },
                    { label: "Total orders", value: data.totalOrders, note: `${data.pendingOrders} pending` },
                    { label: "Customers", value: data.totalCustomers, note: "registered" },
                    { label: "Products", value: data.totalProducts, note: `${data.lowStockProducts.length} low on stock` },
                ]} />

                <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
                    <Panel title="Revenue, last 7 days" action={<span className="text-sm text-ink-2">{pkr(weekRevenue)}</span>}>
                        <ul className="flex h-52 px-5 pt-8 pb-5">
                            {data.revenueByDay.map((day, i) => (
                                <li
                                    key={day.label}
                                    tabIndex={0}
                                    aria-label={`${day.label}: ${pkr(day.revenue)}`}
                                    className="group relative flex flex-1 flex-col items-center gap-2 rounded"
                                >
                                    <span className="flex w-full flex-1 items-end justify-center border-b border-line">
                                        <span
                                            className="w-full max-w-6 rounded-t bg-accent-fill group-hover:brightness-125"
                                            style={{ height: `${day.revenue > 0 ? Math.max((day.revenue / maxRevenue) * 100, 3) : 0}%` }}
                                        />
                                    </span>
                                    <span className="text-xs whitespace-nowrap text-ink-3">{day.label}</span>
                                    <span className={`pointer-events-none absolute -top-7 z-10 hidden rounded-md bg-ink px-2 py-1 text-xs font-semibold whitespace-nowrap text-canvas group-hover:block group-focus:block ${i === 0 ? "left-0" : i === data.revenueByDay.length - 1 ? "right-0" : ""}`}>
                                        {pkr(day.revenue)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel title="Low stock" action={<Link href="/dashboard/products" className={textLink}>Restock</Link>}>
                        {data.lowStockProducts.length === 0 ? (
                            <p className="px-5 pb-5 text-sm text-ink-2">Every active product has 10 or more left.</p>
                        ) : (
                            <ul className="max-h-52 overflow-y-auto px-5 pb-3">
                                {data.lowStockProducts.map(p => (
                                    <li key={p.id} className="flex items-center justify-between gap-3 border-t border-line py-2.5 text-sm">
                                        <span className="min-w-0 truncate">{p.name}</span>
                                        <span className={`shrink-0 font-semibold ${p.stock === 0 ? "text-danger" : "text-ink-2"}`}>
                                            {p.stock === 0 ? "Sold out" : `${p.stock} left`}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                </div>

                <Panel title="Recent orders" action={<Link href="/dashboard/orders" className={textLink}>View all</Link>}>
                    {data.recentOrders.length === 0 ? <Empty>No orders yet.</Empty> : (
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-line">
                                    <th className={`${th} pl-5`}>Order</th>
                                    <th className={`${th} hidden sm:table-cell`}>Date</th>
                                    <th className={th}>Status</th>
                                    <th className={`${th} pr-5 text-right`}>Total</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {data.recentOrders.map(order => (
                                    <tr key={order.id}>
                                        <td className={`${td} pl-5`}>
                                            <span className="block font-semibold">{order.customerName ?? "Guest"}</span>
                                            <span className="block text-xs break-all text-ink-3">{order.orderNumber}</span>
                                        </td>
                                        <td className={`${td} hidden text-ink-2 sm:table-cell`}>{shortDate(order.createdAt)}</td>
                                        <td className={td}><StatusBadge status={order.status} /></td>
                                        <td className={`${td} pr-5 text-right font-semibold whitespace-nowrap tabular-nums`}>{pkr(order.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </Panel>
            </div>
        </>
    );
}

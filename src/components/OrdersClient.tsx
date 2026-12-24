"use client";
import { Fragment, useState } from "react";
import { ChevronRight } from "lucide-react";
import { button, Empty, ErrorNote, ORDER_STATUSES, PageHeader, Panel, pkr, shortDate, StatusBadge, statusColor, statusLabel, td, th } from "@/components/ui";

const statusFlow = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED"];

function OrderRow({ order, onStatusChange }: { order: any; onStatusChange: (status: string) => void }) {
    const [expanded, setExpanded] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState("");

    async function updateStatus(newStatus: string) {
        if (updating) return;
        setUpdating(true);
        setError("");
        try {
            const res = await fetch("/api/orders/update-status", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: order.id, status: newStatus }),
            });
            const json = await res.json();
            if (!res.ok || !json.ok) throw new Error(json.error);
            onStatusChange(newStatus);
        } catch (err) {
            console.error("Status update failed:", err);
            setError("Could not update this order. Try again.");
        } finally {
            setUpdating(false);
        }
    }

    const nextStatus = order.status === "CANCELLED" ? undefined : statusFlow[statusFlow.indexOf(order.status) + 1];
    const finished = order.status === "DELIVERED" || order.status === "CANCELLED";

    return (
        <Fragment>
            <tr className={`cursor-pointer transition-colors hover:bg-sunken ${expanded ? "bg-sunken" : ""}`} onClick={() => setExpanded(e => !e)}>
                <td className={`${td} pl-3 sm:pl-4`}>
                    <div className="flex items-start gap-2">
                        <button
                            aria-expanded={expanded}
                            aria-label={`Details for order ${order.orderNumber}`}
                            onClick={(e) => { e.stopPropagation(); setExpanded(x => !x); }}
                            className="rounded p-0.5 text-ink-3"
                        >
                            <ChevronRight size={16} className={`transition-transform ${expanded ? "rotate-90" : ""}`} />
                        </button>
                        <div className="min-w-0">
                            <span className="block font-semibold">{order.customerName ?? "Guest"}</span>
                            <span className="block text-xs break-all text-ink-3">{order.orderNumber}</span>
                        </div>
                    </div>
                </td>
                <td className={`${td} hidden max-w-56 text-ink-2 lg:table-cell`}>
                    <span className="block truncate">{order.address ?? "No address"}</span>
                </td>
                <td className={`${td} hidden whitespace-nowrap text-ink-2 md:table-cell`}>
                    {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                </td>
                <td className={`${td} hidden whitespace-nowrap text-ink-2 sm:table-cell`}>{shortDate(order.createdAt)}</td>
                <td className={td}><StatusBadge status={order.status} /></td>
                <td className={`${td} pr-5 text-right font-semibold whitespace-nowrap tabular-nums`}>{pkr(order.total)}</td>
            </tr>

            {expanded && (
                <tr className="bg-sunken">
                    <td colSpan={6} className="px-4 pt-3 pb-5 sm:pl-11">
                        <div className="grid gap-6 text-sm md:grid-cols-[2fr_2fr_auto]">
                            <div>
                                <h3 className="mb-2 font-semibold">Items</h3>
                                <ul className="flex flex-col gap-1.5">
                                    {order.items.map((item: any) => (
                                        <li key={item.id} className="flex justify-between gap-4">
                                            <span>{item.name} × {item.quantity}</span>
                                            <span className="whitespace-nowrap text-ink-2 tabular-nums">{pkr(item.price)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h3 className="mb-2 font-semibold">Ship to</h3>
                                <p>{order.customerName ?? "Guest"}</p>
                                {order.phone && <p className="text-ink-2">{order.phone}</p>}
                                {order.address && <p className="text-ink-2">{order.address}</p>}
                            </div>

                            <div className="flex flex-col gap-2 md:w-48">
                                <h3 className="font-semibold">Update status</h3>
                                {nextStatus && (
                                    <button onClick={() => updateStatus(nextStatus)} disabled={updating} className={button.primary}>
                                        {updating ? "Updating..." : `Mark as ${statusLabel(nextStatus).toLowerCase()}`}
                                    </button>
                                )}
                                {!finished && (
                                    <button onClick={() => updateStatus("CANCELLED")} disabled={updating} className={button.danger}>
                                        Cancel order
                                    </button>
                                )}
                                {finished && <p className="text-ink-2">This order is {statusLabel(order.status).toLowerCase()}. Nothing left to do.</p>}
                                {error && <ErrorNote>{error}</ErrorNote>}
                            </div>
                        </div>
                    </td>
                </tr>
            )}
        </Fragment>
    );
}

export default function OrdersClient({ orders: initialOrders, initialStatus }: { orders: any[]; initialStatus?: string }) {
    const [orders, setOrders] = useState(initialOrders);
    const [filter, setFilter] = useState(ORDER_STATUSES.find(s => s === initialStatus) ?? "ALL");

    const tabs = ["ALL", ...ORDER_STATUSES];
    const count = (tab: string) => (tab === "ALL" ? orders.length : orders.filter(o => o.status === tab).length);
    const visible = filter === "ALL" ? orders : orders.filter(o => o.status === filter);

    return (
        <>
            <PageHeader title="Orders">Open an order to see its items and move it along.</PageHeader>

            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                {tabs.map(tab => (
                    <button
                        key={tab}
                        onClick={() => setFilter(tab)}
                        aria-pressed={filter === tab}
                        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${filter === tab ? "border-ink bg-ink font-semibold text-canvas" : "border-line bg-surface text-ink-2 hover:text-ink"}`}
                    >
                        {tab !== "ALL" && <span className="size-2 rounded-full" style={{ background: statusColor(tab) }} />}
                        {tab === "ALL" ? "All" : statusLabel(tab)}
                        <span className="tabular-nums opacity-75">{count(tab)}</span>
                    </button>
                ))}
            </div>

            <Panel>
                {visible.length === 0 ? (
                    <Empty>{orders.length === 0 ? "No orders yet." : `No ${statusLabel(filter).toLowerCase()} orders.`}</Empty>
                ) : (
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-line">
                                <th className={`${th} pl-10 sm:pl-11`}>Customer</th>
                                <th className={`${th} hidden lg:table-cell`}>Address</th>
                                <th className={`${th} hidden md:table-cell`}>Items</th>
                                <th className={`${th} hidden sm:table-cell`}>Date</th>
                                <th className={th}>Status</th>
                                <th className={`${th} pr-5 text-right`}>Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {visible.map(order => (
                                <OrderRow
                                    key={order.id}
                                    order={order}
                                    onStatusChange={status => setOrders(all => all.map(o => (o.id === order.id ? { ...o, status } : o)))}
                                />
                            ))}
                        </tbody>
                    </table>
                )}
            </Panel>
        </>
    );
}

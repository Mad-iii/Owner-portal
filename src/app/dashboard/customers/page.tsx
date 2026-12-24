"use client";

import React, { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Empty, PageHeader, Panel, pkr, shortDate, StatusBadge, td, th } from "@/components/ui";

interface OrderItem {
    id: string;
    name: string;
    quantity: number;
    price: number;
}

interface Order {
    id: string;
    orderNumber: string;
    status: string;
    total: number;
    currency: string;
    createdAt: string;
    items: OrderItem[];
}

interface Customer {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    address: string | null;
    createdAt: string;
    orderCount: number;
    totalSpent: number;
    orders: Order[];
}

export default function CustomersPage() {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    useEffect(() => {
        fetch("/api/customers")
            .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
            .then(setCustomers)
            .catch(() => setFailed(true))
            .finally(() => setLoading(false));
    }, []);

    const totalOrders = customers.reduce((s, c) => s + c.orderCount, 0);
    const toggle = (id: string) => setExpandedId(prev => (prev === id ? null : id));

    return (
        <>
            <PageHeader title="Customers">
                {customers.length} registered, {totalOrders} delivered order{totalOrders !== 1 ? "s" : ""}. Open a customer to see their history.
            </PageHeader>

            <Panel>
                {loading ? <Empty>Loading...</Empty>
                    : failed ? <Empty>Could not load customers. Refresh the page to try again.</Empty>
                    : customers.length === 0 ? <Empty>No customers yet. They appear here after they sign in to your store.</Empty>
                    : (
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-line">
                                    <th className={`${th} pl-10 sm:pl-11`}>Customer</th>
                                    <th className={`${th} hidden md:table-cell`}>Phone</th>
                                    <th className={`${th} hidden lg:table-cell`}>Address</th>
                                    <th className={`${th} hidden sm:table-cell`}>Joined</th>
                                    <th className={`${th} text-right`}>Orders</th>
                                    <th className={`${th} pr-5 text-right`}>Total spent</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {customers.map(customer => {
                                    const expanded = expandedId === customer.id;
                                    return (
                                        <React.Fragment key={customer.id}>
                                            <tr onClick={() => toggle(customer.id)} className={`cursor-pointer transition-colors hover:bg-sunken ${expanded ? "bg-sunken" : ""}`}>
                                                <td className={`${td} pl-3 sm:pl-4`}>
                                                    <div className="flex items-start gap-2">
                                                        <button
                                                            aria-expanded={expanded}
                                                            aria-label={`Order history for ${customer.name ?? customer.email}`}
                                                            onClick={(e) => { e.stopPropagation(); toggle(customer.id); }}
                                                            className="rounded p-0.5 text-ink-3"
                                                        >
                                                            <ChevronRight size={16} className={`transition-transform ${expanded ? "rotate-90" : ""}`} />
                                                        </button>
                                                        <div className="min-w-0">
                                                            <span className="block font-semibold">{customer.name ?? "No name"}</span>
                                                            <span className="block text-xs break-all text-ink-3">{customer.email}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className={`${td} hidden whitespace-nowrap text-ink-2 md:table-cell`}>{customer.phone ?? "—"}</td>
                                                <td className={`${td} hidden max-w-56 text-ink-2 lg:table-cell`}>
                                                    <span className="block truncate">{customer.address ?? "—"}</span>
                                                </td>
                                                <td className={`${td} hidden whitespace-nowrap text-ink-2 sm:table-cell`}>{shortDate(customer.createdAt)}</td>
                                                <td className={`${td} text-right tabular-nums`}>{customer.orderCount}</td>
                                                <td className={`${td} pr-5 text-right font-semibold whitespace-nowrap tabular-nums`}>
                                                    {customer.totalSpent > 0 ? pkr(customer.totalSpent) : "—"}
                                                </td>
                                            </tr>

                                            {expanded && (
                                                <tr className="bg-sunken">
                                                    <td colSpan={6} className="px-4 pt-3 pb-5 text-sm sm:pl-11">
                                                        <p className="mb-3 text-ink-2 lg:hidden">
                                                            {[customer.phone, customer.address].filter(Boolean).join(", ") || "No contact details"}
                                                        </p>
                                                        {customer.orders.length === 0 ? <p className="text-ink-2">No orders yet.</p> : (
                                                            <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
                                                                {customer.orders.map(order => (
                                                                    <li key={order.id} className="px-4 py-3">
                                                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                                                                            <span className="font-semibold break-all">{order.orderNumber}</span>
                                                                            <StatusBadge status={order.status} />
                                                                            <span className="text-ink-2">{shortDate(order.createdAt)}</span>
                                                                            <span className="ml-auto font-semibold whitespace-nowrap tabular-nums">{pkr(order.total)}</span>
                                                                        </div>
                                                                        <p className="mt-1.5 text-ink-2">
                                                                            {order.items.map(item => `${item.name} × ${item.quantity} (${pkr(item.price)})`).join(", ")}
                                                                        </p>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        )}
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
            </Panel>
        </>
    );
}

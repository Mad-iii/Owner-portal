import type { ReactNode } from "react";

export const ORDER_STATUSES = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export const statusLabel = (status: string) => status.charAt(0) + status.slice(1).toLowerCase();
export const statusColor = (status: string) => `var(--st-${status.toLowerCase()}, var(--ink-3))`;

export const pkr = (amount: number) => `PKR ${amount.toLocaleString("en-PK")}`;
export const shortDate = (date: string | Date) =>
    new Date(date).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });

const buttonBase = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-50";
export const button = {
    primary: `${buttonBase} bg-accent-fill text-white hover:brightness-110`,
    secondary: `${buttonBase} border border-line bg-surface text-ink hover:bg-sunken`,
    danger: `${buttonBase} bg-danger-soft text-danger hover:brightness-95`,
};

export const field = "w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-3";
export const fieldLabel = "mb-1.5 block text-sm font-medium text-ink-2";

export const th = "px-4 py-3 text-left text-xs font-semibold text-ink-3 whitespace-nowrap";
export const td = "px-4 py-3.5 text-sm";

export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
    return (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
                {children && <p className="mt-1 text-sm text-ink-2">{children}</p>}
            </div>
            {action}
        </header>
    );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <section className={`overflow-hidden rounded-xl border border-line bg-surface ${className}`}>
            {title && (
                <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-3">
                    <h2 className="font-display text-lg font-semibold">{title}</h2>
                    {action}
                </div>
            )}
            {children}
        </section>
    );
}

/** Headline figures side by side in one panel. */
export function Figures({ items }: { items: { label: string; value: ReactNode; note?: ReactNode }[] }) {
    return (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
            {items.map(({ label, value, note }) => (
                <div key={label} className="bg-surface p-4 sm:p-5">
                    <dt className="text-sm text-ink-2">{label}</dt>
                    <dd className="mt-1 font-display text-xl font-bold tracking-tight sm:text-2xl">{value}</dd>
                    {note && <dd className="mt-0.5 text-xs text-ink-3">{note}</dd>}
                </div>
            ))}
        </dl>
    );
}

export function StatusBadge({ status }: { status: string }) {
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-ink">
            <span className="size-2 rounded-full" style={{ background: statusColor(status) }} />
            {statusLabel(status)}
        </span>
    );
}

export function Empty({ children }: { children: ReactNode }) {
    return <p className="px-5 py-14 text-center text-sm text-ink-2">{children}</p>;
}

export function ErrorNote({ children }: { children: ReactNode }) {
    return <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{children}</p>;
}

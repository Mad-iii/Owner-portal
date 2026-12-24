"use client";
// src/app/reviews/ReviewsClient.tsx  (Owner-portal)

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Star, Trash2, Upload } from "lucide-react";
import { button, Empty, ErrorNote, field, fieldLabel, PageHeader, Panel, shortDate, td, th } from "@/components/ui";

interface Review {
    id: string;
    productId: string;
    productName: string;
    customerEmail: string | null;
    customerName: string | null;
    rating: number;
    title: string | null;
    body: string;
    verified: boolean;
    source: string;
    status: string;
    createdAt: string;
}

interface StarBreakdown { star: number; count: number; }
interface Product { id: string; name: string; }

interface Props {
    reviews: Review[];
    total: number;
    page: number;
    totalPages: number;
    averageRating: number;
    totalReviews: number;
    starBreakdown: StarBreakdown[];
    products: Product[];
    storeId: string;
    filters: { productId?: string; rating?: number; source?: string };
}

// ─── Star renderer ───────────────────────────────────────────────────────────
function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
    return (
        <span className="flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={size} className={s <= rating ? "fill-star text-star" : "text-line-strong"} />
            ))}
        </span>
    );
}

// ─── CSV preview row ─────────────────────────────────────────────────────────
interface CsvPreviewRow {
    productId: string; productName?: string; customerEmail?: string;
    customerName?: string; rating: string; title?: string; body: string; createdAt?: string;
}

const CSV_COLUMNS = ["productId", "productName", "customerEmail", "customerName", "rating", "title", "body", "createdAt"];

function parseCsv(text: string): CsvPreviewRow[] {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map((h) => {
        const name = h.trim().replace(/^"|"$/g, "");
        return CSV_COLUMNS.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name;
    });
    return lines.slice(1).map((line) => {
        const vals = line
            .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/) // commas inside quotes belong to the value
            .map((v) => v.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
        const row: Record<string, string> = {};
        headers.forEach((h, i) => { row[h] = vals[i] ?? ""; });
        return row as unknown as CsvPreviewRow;
    });
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function ReviewsClient({
    reviews, total, page, totalPages, averageRating, totalReviews,
    starBreakdown, products, storeId, filters,
}: Props) {
    const router = useRouter();

    // ── Filters ──
    const [filterProduct, setFilterProduct] = useState(filters.productId ?? "");
    const [filterRating, setFilterRating] = useState(filters.rating?.toString() ?? "");
    const [filterSource, setFilterSource] = useState(filters.source ?? "");

    const applyFilters = () => {
        const params = new URLSearchParams();
        if (filterProduct) params.set("productId", filterProduct);
        if (filterRating) params.set("rating", filterRating);
        if (filterSource) params.set("source", filterSource);
        router.push(`/reviews?${params.toString()}`);
    };

    const clearFilters = () => {
        setFilterProduct(""); setFilterRating(""); setFilterSource("");
        router.push("/reviews");
    };

    // ── Delete ──
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState(false);
    const deleteReview = async (id: string) => {
        if (!confirm("Delete this review? This cannot be undone.")) return;
        setDeletingId(id);
        setDeleteError(false);
        const res = await fetch(`/api/reviews/${id}`, { method: "DELETE" }).catch(() => null);
        setDeletingId(null);
        if (!res?.ok) { setDeleteError(true); return; }
        router.refresh();
    };

    // ── CSV import ──
    const [showImport, setShowImport] = useState(false);
    const [csvRows, setCsvRows] = useState<CsvPreviewRow[]>([]);
    const [importing, setImporting] = useState(false);
    const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const text = ev.target?.result as string;
            setCsvRows(parseCsv(text));
            setImportResult(null);
        };
        reader.readAsText(file);
    }, []);

    const runImport = async () => {
        if (csvRows.length === 0) return;
        setImporting(true);
        const res = await fetch("/api/reviews/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ storeId, rows: csvRows }),
        });
        const data = await res.json();
        setImportResult(data);
        setImporting(false);
        if (data.imported > 0) router.refresh();
    };

    const closeImport = () => {
        setShowImport(false);
        setCsvRows([]);
        setImportResult(null);
        if (fileRef.current) fileRef.current.value = "";
    };

    const goToPage = (p: number) => {
        const params = new URLSearchParams(window.location.search);
        params.set("page", String(p));
        router.push(`/reviews?${params.toString()}`);
    };

    // ── Render ──
    return (
        <>
            <PageHeader
                title="Reviews"
                action={<button onClick={() => setShowImport(!showImport)} aria-expanded={showImport} className={button.secondary}><Upload size={16} /> Import CSV</button>}
            >
                What customers say about your products
            </PageHeader>

            <div className="flex flex-col gap-5">
                <Panel>
                    <div className="grid gap-6 p-5 sm:grid-cols-[auto_1fr] sm:gap-12">
                        <div>
                            <p className="font-display text-5xl font-bold tracking-tight">{averageRating || "—"}</p>
                            <div className="mt-2"><Stars rating={Math.round(averageRating)} /></div>
                            <p className="mt-1.5 text-sm text-ink-2">{totalReviews.toLocaleString()} review{totalReviews !== 1 ? "s" : ""}</p>
                        </div>
                        <ul className="flex flex-col justify-center gap-2">
                            {starBreakdown.map(({ star, count }) => (
                                <li key={star} className="flex items-center gap-3 text-sm">
                                    <span className="w-12 whitespace-nowrap text-ink-2">{star} star</span>
                                    <span className="h-2 flex-1 rounded-r bg-sunken">
                                        <span className="block h-full rounded-r bg-star" style={{ width: `${totalReviews > 0 ? (count / totalReviews) * 100 : 0}%` }} />
                                    </span>
                                    <span className="w-8 text-right font-semibold tabular-nums">{count}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </Panel>

                {showImport && (
                    <Panel title="Import reviews from CSV">
                        <div className="flex flex-col gap-4 px-5 pb-5 text-sm">
                            <p className="text-ink-2">
                                Required columns: <code className="rounded bg-sunken px-1">productId, rating, body</code>.
                                Optional: <code className="rounded bg-sunken px-1">productName, customerEmail, customerName, title, createdAt</code>.
                            </p>

                            <div className="flex flex-wrap items-center gap-3">
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept=".csv"
                                    aria-label="CSV file"
                                    onChange={onFileChange}
                                    className="max-w-full cursor-pointer text-ink-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-sunken file:px-3 file:py-2 file:font-semibold file:text-ink"
                                />
                                {csvRows.length > 0 && <span className="text-ink-2">{csvRows.length} rows found</span>}
                            </div>

                            {csvRows.length > 0 && (
                                <div className="overflow-x-auto rounded-lg border border-line">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b border-line">
                                                {["productId", "rating", "customerEmail", "title", "body"].map((h) => <th key={h} className={th}>{h}</th>)}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-line">
                                            {csvRows.slice(0, 5).map((row, i) => (
                                                <tr key={i}>
                                                    <td className={td}>{row.productId}</td>
                                                    <td className={td}>{row.rating}</td>
                                                    <td className={td}>{row.customerEmail || "—"}</td>
                                                    <td className={td}>{row.title || "—"}</td>
                                                    <td className={`${td} max-w-xs truncate`}>{row.body}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {csvRows.length > 5 && <p className="border-t border-line px-4 py-2 text-ink-3">and {csvRows.length - 5} more rows</p>}
                                </div>
                            )}

                            {importResult && (
                                <div role="status" className={`rounded-lg px-4 py-3 ${importResult.imported > 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>
                                    <p className="font-semibold">{importResult.imported} imported, {importResult.skipped} skipped</p>
                                    {importResult.errors.slice(0, 5).map((e, i) => <p key={i} className="mt-1">{e}</p>)}
                                </div>
                            )}

                            <div className="flex gap-2">
                                <button onClick={runImport} disabled={importing || csvRows.length === 0} className={button.primary}>
                                    {importing ? "Importing..." : `Import ${csvRows.length} rows`}
                                </button>
                                <button onClick={closeImport} className={button.secondary}>Cancel</button>
                            </div>
                        </div>
                    </Panel>
                )}

                <div className="flex flex-wrap items-end gap-3">
                    <div className="w-full sm:w-56">
                        <label htmlFor="filter-product" className={fieldLabel}>Product</label>
                        <select id="filter-product" value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)} className={field}>
                            <option value="">All products</option>
                            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </div>
                    <div className="min-w-[40%] flex-1 sm:w-36 sm:min-w-0 sm:flex-none">
                        <label htmlFor="filter-rating" className={fieldLabel}>Rating</label>
                        <select id="filter-rating" value={filterRating} onChange={(e) => setFilterRating(e.target.value)} className={field}>
                            <option value="">All ratings</option>
                            {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} star{r !== 1 ? "s" : ""}</option>)}
                        </select>
                    </div>
                    <div className="min-w-[40%] flex-1 sm:w-36 sm:min-w-0 sm:flex-none">
                        <label htmlFor="filter-source" className={fieldLabel}>Source</label>
                        <select id="filter-source" value={filterSource} onChange={(e) => setFilterSource(e.target.value)} className={field}>
                            <option value="">All sources</option>
                            <option value="organic">Organic</option>
                            <option value="csv">CSV import</option>
                        </select>
                    </div>
                    <button onClick={applyFilters} className={button.primary}>Filter</button>
                    <button onClick={clearFilters} className={button.secondary}>Clear</button>
                    <span className="ml-auto py-2 text-sm text-ink-2">{total} result{total !== 1 ? "s" : ""}</span>
                </div>

                {deleteError && <ErrorNote>Could not delete that review. Try again.</ErrorNote>}

                <Panel>
                    {reviews.length === 0 ? <Empty>{totalReviews === 0 ? "No reviews yet." : "No reviews match these filters."}</Empty> : (
                        <ul className="divide-y divide-line">
                            {reviews.map((review) => (
                                <li key={review.id} className="flex gap-4 p-5">
                                    <div className="grid min-w-0 flex-1 gap-x-8 gap-y-3 md:grid-cols-[13rem_1fr]">
                                        <div className="min-w-0 text-sm">
                                            <p className="font-semibold">{review.customerName || "No name"}</p>
                                            <p className="text-xs break-all text-ink-3">{review.customerEmail || "No email"}</p>
                                            <p className="mt-1.5 text-xs text-ink-2">
                                                {shortDate(review.createdAt)}, {review.source === "csv" ? "CSV import" : "organic"}
                                            </p>
                                            {review.verified && (
                                                <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-success"><BadgeCheck size={14} /> Verified</p>
                                            )}
                                        </div>
                                        <div className="min-w-0 text-sm">
                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                <Stars rating={review.rating} size={15} />
                                                <span className="text-ink-2">{review.productName}</span>
                                            </div>
                                            {review.title && <p className="mt-2 font-semibold">{review.title}</p>}
                                            <p className="mt-1 max-w-prose text-ink-2">{review.body}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => deleteReview(review.id)}
                                        disabled={deletingId === review.id}
                                        aria-label={`Delete review by ${review.customerName || "customer"}`}
                                        title="Delete review"
                                        className="self-start rounded-lg p-2 text-ink-3 hover:bg-danger-soft hover:text-danger disabled:opacity-30"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>

                {totalPages > 1 && (
                    <nav aria-label="Review pages" className="flex flex-wrap justify-center gap-2">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                            <button
                                key={p}
                                onClick={() => goToPage(p)}
                                aria-current={p === page ? "page" : undefined}
                                className={`size-9 rounded-lg text-sm font-semibold ${p === page ? "bg-ink text-canvas" : "border border-line bg-surface text-ink-2 hover:bg-sunken"}`}
                            >
                                {p}
                            </button>
                        ))}
                    </nav>
                )}
            </div>
        </>
    );
}

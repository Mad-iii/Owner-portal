"use client";

import React, { useEffect, useState } from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import { button, Empty, ErrorNote, field, fieldLabel, PageHeader, Panel, pkr } from "@/components/ui";

interface Product {
    id: string;
    name: string;
    sku?: string;
    price: number;
    stock: number;
    category?: string;
    img?: string;
    images: string[];
    description?: string;
    materials?: string;
    active: boolean;
}

const emptyForm = {
    name: "",
    sku: "",
    price: "",
    stock: "",
    category: "",
    img: "",
    images: ["", "", "", ""] as string[],
    description: "",
    materials: "",
    active: true,
};

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
    const [error, setError] = useState("");

    async function loadProducts() {
        setLoading(true);
        const res = await fetch("/api/products");
        if (res.ok) setProducts(await res.json());
        setLoading(false);
    }

    useEffect(() => { loadProducts(); }, []);

    useEffect(() => {
        if (!showModal) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowModal(false); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [showModal]);

    function openAdd() {
        setEditingProduct(null);
        setForm(emptyForm);
        setError("");
        setShowModal(true);
    }

    function openEdit(p: Product) {
        setEditingProduct(p);
        const imgs = [...(p.images || [])];
        while (imgs.length < 4) imgs.push("");
        setForm({
            name: p.name,
            sku: p.sku ?? "",
            price: String(p.price),
            stock: String(p.stock),
            category: p.category ?? "",
            img: p.img ?? "",
            images: imgs as [string, string, string, string],
            description: p.description ?? "",
            materials: p.materials ?? "",
            active: p.active,
        });
        setError("");
        setShowModal(true);
    }

    // Upload image file to Vercel Blob (or fallback: just store the URL typed in)
    async function handleImageUpload(file: File, slot: number) {
        setUploadingSlot(slot);
        setError("");
        try {
            const formData = new FormData();
            formData.append("file", file);
            const res = await fetch("/api/upload", { method: "POST", body: formData });
            if (res.ok) {
                const { url } = await res.json();
                setImageSlot(slot, url);
            } else {
                setError("Upload failed. Paste an image URL instead.");
            }
        } catch {
            setError("Upload failed. Paste an image URL instead.");
        } finally {
            setUploadingSlot(null);
        }
    }

    function setImageSlot(slot: number, value: string) {
        setForm(f => {
            const imgs = [...f.images] as [string, string, string, string];
            imgs[slot] = value;
            // Keep img (main image) in sync with slot 0
            return { ...f, images: imgs, img: slot === 0 ? value : f.img };
        });
    }

    async function handleSave() {
        setSaving(true);
        const cleanImages = form.images.filter(Boolean);
        const payload = {
            name: form.name,
            sku: form.sku || null,
            price: parseFloat(form.price),
            stock: parseInt(form.stock),
            category: form.category || null,
            img: cleanImages[0] || form.img || null,
            images: cleanImages,
            description: form.description || null,
            materials: form.materials || null,
            active: form.active,
        };

        setError("");
        const res = await fetch(editingProduct ? `/api/products?id=${editingProduct.id}` : "/api/products", {
            method: editingProduct ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }).catch(() => null);
        setSaving(false);

        if (!res?.ok) {
            setError("Could not save this product. Check the price and stock are numbers, then try again.");
            return;
        }
        setShowModal(false);
        loadProducts();
    }

    async function handleDelete(id: string) {
        if (!confirm("Delete this product?")) return;
        setError("");
        setDeletingId(id);
        const res = await fetch(`/api/products?id=${id}`, { method: "DELETE" }).catch(() => null);
        setDeletingId(null);
        if (!res?.ok) {
            setError("Could not delete this product. If it has orders or reviews, edit it and turn off Active instead.");
            return;
        }
        loadProducts();
    }

    const textFields = [
        { label: "Name *", key: "name", placeholder: "e.g. Rani Haar", wide: true },
        { label: "Price (PKR) *", key: "price", placeholder: "e.g. 15000", numeric: true },
        { label: "Stock *", key: "stock", placeholder: "e.g. 5", numeric: true },
        { label: "Category", key: "category", placeholder: "e.g. Necklaces" },
        { label: "SKU", key: "sku", placeholder: "e.g. RH-001" },
    ];

    return (
        <>
            <PageHeader title="Products" action={<button onClick={openAdd} className={button.primary}><Plus size={17} /> Add product</button>}>
                {products.length} product{products.length !== 1 ? "s" : ""} in your catalogue
            </PageHeader>

            {error && !showModal && <div className="mb-4"><ErrorNote>{error}</ErrorNote></div>}

            {loading ? <Panel><Empty>Loading...</Empty></Panel>
                : products.length === 0 ? <Panel><Empty>No products yet. Add your first one to start selling.</Empty></Panel>
                : (
                    <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
                        {products.map(product => {
                            const photos = (product.images?.length ? product.images : [product.img]).filter(Boolean) as string[];
                            return (
                                <li key={product.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
                                    <div className={`relative aspect-[4/3] bg-sunken ${product.active ? "" : "opacity-60"}`}>
                                        {photos[0]
                                            ? <img src={photos[0]} alt="" className="absolute inset-0 size-full object-cover" />
                                            : <span className="flex size-full items-center justify-center text-sm text-ink-3">No photo</span>}
                                        {photos.length > 1 && (
                                            <div className="absolute bottom-2 left-2 flex gap-1.5">
                                                {photos.slice(1, 4).map((url, i) => (
                                                    <img key={i} src={url} alt="" className="size-10 rounded-md border-2 border-surface object-cover" />
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-1 flex-col p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <h2 className="font-semibold">{product.name}</h2>
                                            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${product.active ? "bg-success-soft text-success" : "bg-sunken text-ink-2"}`}>
                                                {product.active ? "Active" : "Inactive"}
                                            </span>
                                        </div>
                                        {product.category && <p className="text-sm text-ink-3">{product.category}</p>}

                                        <div className="mt-auto flex items-baseline justify-between gap-3 pt-4">
                                            <span className="font-display text-lg font-bold">{pkr(product.price)}</span>
                                            <span className={`text-sm ${product.stock < 10 ? "font-semibold text-danger" : "text-ink-2"}`}>
                                                {product.stock} in stock
                                            </span>
                                        </div>

                                        <div className="mt-3 flex gap-2">
                                            <button onClick={() => openEdit(product)} className={`${button.secondary} flex-1`}>Edit</button>
                                            <button onClick={() => handleDelete(product.id)} disabled={deletingId === product.id} className={button.danger}>
                                                {deletingId === product.id ? "Deleting..." : "Delete"}
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
                    <div role="dialog" aria-modal="true" aria-labelledby="product-title" className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-surface sm:rounded-2xl">
                        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
                            <h2 id="product-title" className="font-display text-xl font-bold">{editingProduct ? "Edit product" : "Add product"}</h2>
                            <button onClick={() => setShowModal(false)} aria-label="Close" className="-mr-2 rounded-lg p-2 text-ink-2 hover:bg-sunken"><X size={18} /></button>
                        </div>

                        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-6">
                            <fieldset>
                                <legend className={fieldLabel}>Photos, up to 4. The first is the main photo.</legend>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {[0, 1, 2, 3].map(slot => (
                                        <div key={slot} className="overflow-hidden rounded-lg border border-line-strong">
                                            {form.images[slot] ? (
                                                <div className="relative h-28 bg-sunken">
                                                    <img
                                                        key={form.images[slot]}
                                                        src={form.images[slot]}
                                                        alt={`Photo ${slot + 1}`}
                                                        className="size-full object-cover"
                                                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                                                    />
                                                    <button
                                                        onClick={() => setImageSlot(slot, "")}
                                                        aria-label={`Remove photo ${slot + 1}`}
                                                        className="absolute top-1.5 right-1.5 rounded-full bg-black/65 p-1 text-white hover:bg-black"
                                                    ><X size={14} /></button>
                                                    {slot === 0 && <span className="absolute bottom-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 text-xs font-semibold text-white">Main</span>}
                                                </div>
                                            ) : (
                                                <label className="flex h-28 cursor-pointer flex-col items-center justify-center gap-1.5 bg-sunken text-xs text-ink-2 focus-within:outline-2 focus-within:outline-accent hover:text-ink">
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="sr-only"
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file) handleImageUpload(file, slot);
                                                        }}
                                                    />
                                                    {uploadingSlot === slot ? "Uploading..." : <><ImagePlus size={20} />{slot === 0 ? "Main photo" : `Photo ${slot + 1}`}</>}
                                                </label>
                                            )}
                                            <input
                                                value={form.images[slot]}
                                                onChange={(e) => setImageSlot(slot, e.target.value)}
                                                placeholder="or paste a URL"
                                                aria-label={`Photo ${slot + 1} URL`}
                                                className="w-full border-t border-line bg-surface px-2 py-1.5 text-xs placeholder:text-ink-3"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </fieldset>

                            <div className="grid gap-4 sm:grid-cols-2">
                                {textFields.map(({ label, key, placeholder, wide, numeric }) => (
                                    <div key={key} className={wide ? "sm:col-span-2" : ""}>
                                        <label htmlFor={`product-${key}`} className={fieldLabel}>{label}</label>
                                        <input
                                            id={`product-${key}`}
                                            inputMode={numeric ? "decimal" : undefined}
                                            value={(form as any)[key]}
                                            onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                                            placeholder={placeholder}
                                            className={field}
                                        />
                                    </div>
                                ))}
                            </div>

                            <div>
                                <label htmlFor="product-description" className={fieldLabel}>Description</label>
                                <textarea
                                    id="product-description"
                                    value={form.description}
                                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                                    placeholder="A beautiful piece handcrafted in Lahore..."
                                    rows={3}
                                    className={field}
                                />
                            </div>

                            <div>
                                <label htmlFor="product-materials" className={fieldLabel}>Materials and making</label>
                                <textarea
                                    id="product-materials"
                                    value={form.materials}
                                    onChange={e => setForm(f => ({ ...f, materials: e.target.value }))}
                                    placeholder="Sterling silver, hand-polished kundan stones..."
                                    rows={2}
                                    className={field}
                                />
                            </div>

                            <label htmlFor="active" className="flex items-center gap-3 text-sm">
                                <input
                                    type="checkbox"
                                    id="active"
                                    checked={form.active}
                                    onChange={e => setForm(f => ({ ...f, active: e.target.checked }))}
                                    className="size-4 accent-accent-fill"
                                />
                                Active (visible in your store)
                            </label>
                        </div>

                        <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:px-6">
                            {error && <ErrorNote>{error}</ErrorNote>}
                            <div className="flex justify-end gap-2">
                                <button onClick={() => setShowModal(false)} className={button.secondary}>Cancel</button>
                                <button onClick={handleSave} disabled={saving || !form.name || !form.price || !form.stock} className={button.primary}>
                                    {saving ? "Saving..." : editingProduct ? "Save changes" : "Add product"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

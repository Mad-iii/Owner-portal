"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTheme } from "@/components/ThemeProvider";
import {
    LayoutDashboard, ShoppingCart, Package, Users,
    BarChart2, LogOut, Sun, Moon, Star, Menu, X,
} from "lucide-react";

const navItems = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/orders", label: "Orders", icon: ShoppingCart },
    { href: "/dashboard/products", label: "Products", icon: Package },
    { href: "/dashboard/customers", label: "Customers", icon: Users },
    { href: "/dashboard/analytics", label: "Analytics", icon: BarChart2 },
    { href: "/reviews", label: "Reviews", icon: Star },
];

const item = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors";
const idle = "text-plum-ink hover:bg-plum-2 hover:text-white";

export default function Sidebar({ storeName }: { storeName: string }) {
    const pathname = usePathname();
    const { theme, toggle } = useTheme();
    const [open, setOpen] = useState(false);

    return (
        <aside className="relative z-20 shrink-0 bg-plum text-white md:flex md:w-60 md:flex-col">
            <div className="flex items-center justify-between px-4 py-3 md:px-5 md:pt-7 md:pb-6">
                <div className="min-w-0">
                    <p className="truncate font-display text-lg leading-tight font-bold">{storeName}</p>
                    <p className="text-xs text-plum-ink">Owner Portal</p>
                </div>
                <button
                    onClick={() => setOpen(o => !o)}
                    aria-expanded={open}
                    aria-label={open ? "Close menu" : "Open menu"}
                    className="-mr-2 rounded-lg p-2.5 hover:bg-plum-2 md:hidden"
                >
                    {open ? <X size={20} /> : <Menu size={20} />}
                </button>
            </div>

            <div className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col bg-plum px-3 pb-4 shadow-xl md:static md:flex md:flex-1 md:shadow-none`}>
                <nav className="flex flex-1 flex-col gap-1">
                    {navItems.map(({ href, label, icon: Icon }) => {
                        const active = pathname === href;
                        return (
                            <Link
                                key={href}
                                href={href}
                                onClick={() => setOpen(false)}
                                aria-current={active ? "page" : undefined}
                                className={`${item} ${active ? "bg-accent-fill font-semibold text-white" : idle}`}
                            >
                                <Icon size={17} />
                                {label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="mt-3 flex flex-col gap-1 border-t border-plum-2 pt-3">
                    <button onClick={toggle} className={`${item} ${idle}`}>
                        {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
                        {theme === "dark" ? "Light mode" : "Dark mode"}
                    </button>
                    <button onClick={() => signOut({ callbackUrl: "/login" })} className={`${item} ${idle}`}>
                        <LogOut size={17} />
                        Sign out
                    </button>
                </div>
            </div>
        </aside>
    );
}

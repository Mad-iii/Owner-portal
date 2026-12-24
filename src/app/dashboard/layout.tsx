import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    if (!session) redirect("/login");

    return (
        <div className="flex h-dvh flex-col md:flex-row">
            <Sidebar storeName={session.user.name ?? "Your Store"} />
            <main className="min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
                <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-9">{children}</div>
            </main>
        </div>
    );
}

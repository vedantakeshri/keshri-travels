
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const navigation = [
  {
    name: "Dashboard",
    href: "/admin/dashboard",
    icon: "▦",
  },
  {
    name: "Enquiries",
    href: "/admin/dashboard#enquiries",
    icon: "▤",
  },
  {
    name: "Bookings",
    href: "/admin/bookings",
    icon: "✈",
  },
  {
    name: "Payments",
    href: "/admin/payments",
    icon: "₹",
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const logout = async () => {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout failed:", error.message);
      setLoggingOut(false);
      return;
    }

    router.push("/admin/login");
  };

  const isActive = (href: string) => {
    if (href.includes("#")) {
      return pathname === href.split("#")[0];
    }

    return pathname === href;
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="sticky top-0 z-50 flex items-center justify-between bg-[#101c35] px-4 py-3 text-white shadow-lg lg:hidden">
        <Link
          href="/admin/dashboard"
          className="flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-xl font-black">
            K
          </div>

          <h1 className="text-base font-black tracking-wide">
            KESHRI <span className="text-orange-400">TRAVELS</span>
          </h1>
        </Link>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-2xl transition hover:bg-white/10"
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </header>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="fixed inset-x-0 top-[64px] z-40 border-t border-white/10 bg-[#101c35] p-4 text-white shadow-xl lg:hidden">
          <nav className="flex flex-col gap-2">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  isActive(item.href)
                    ? "bg-orange-500 text-white"
                    : "text-slate-300 hover:bg-white/10"
                }`}
              >
                <span>{item.icon}</span>
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="mt-4 rounded-xl bg-white/5 p-4">
            <p className="text-xs text-slate-400">
              Business location
            </p>
            <p className="mt-1 text-sm font-semibold">
              Danapur Cantt
            </p>
            <p className="text-xs text-slate-400">
              Patna, Bihar
            </p>
          </div>

          <button
            onClick={logout}
            disabled={loggingOut}
            className="mt-4 w-full rounded-xl border border-white/15 px-4 py-3 text-left text-sm font-semibold text-slate-200 transition hover:bg-red-500/20 disabled:opacity-50"
          >
            ↪ {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden bg-[#101c35] text-white lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-xl font-black">
            K
          </div>

          <h1 className="text-lg font-black tracking-wide">
            KESHRI <span className="text-orange-400">TRAVELS</span>
          </h1>
        </div>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col gap-2 p-4">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                isActive(item.href)
                  ? "bg-orange-500 text-white"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span>{item.icon}</span>
              {item.name}
            </Link>
          ))}
        </nav>

        {/* Business Information & Logout */}
        <div className="border-t border-white/10 p-5">
          <div className="rounded-xl bg-white/5 p-4">
            <p className="text-xs text-slate-400">
              Business location
            </p>
            <p className="mt-2 text-sm font-semibold">
              Danapur Cantt
            </p>
            <p className="text-xs text-slate-400">
              Patna, Bihar
            </p>
          </div>

          <button
            onClick={logout}
            disabled={loggingOut}
            className="mt-4 w-full rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-red-500/20 hover:text-white disabled:opacity-50"
          >
            ↪ {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>
    </>
  );
}

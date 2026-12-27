
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

// const navigation = [
//   {
//     title: "WORKSPACE",
//     items: [
//       { name: "Overview", href: "/admin/dashboard", icon: "◫" },
//       { name: "Enquiries", href: "/admin/enquiries", icon: "▤" },
//       { name: "Bookings", href: "/admin/bookings", icon: "✈" },
//       { name: "Customers", href: "/admin/customers", icon: "♙" },
//     ],
//   },
//   {
//     title: "FINANCIAL",
//     items: [
//       { name: "Payments", href: "/admin/payments", icon: "₹" },
//       { name: "Reports", href: "/admin/reports", icon: "▥" },
//     ],
//   },
//   {
//     title: "PREFERENCES",
//     items: [
//       { name: "Settings", href: "/admin/settings", icon: "⚙" },
//     ],
//   },
// ];




const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { name: "Overview", href: "/admin/dashboard", icon: "◫" },
      { name: "Leads & Enquiries", href: "/admin/enquiries", icon: "◉" },
      { name: "Bookings", href: "/admin/bookings", icon: "✈" },
      { name: "Customers", href: "/admin/customers", icon: "♙" },
    ],
  },
  {
    title: "SALES & OPERATIONS",
    items: [
      { name: "Tour Packages", href: "/admin/packages", icon: "⌑" },
      { name: "Quotations", href: "/admin/quotations", icon: "▤" },
      { name: "Follow-ups", href: "/admin/follow-ups", icon: "◷" },
    ],
  },
  {
    title: "FINANCIAL",
    items: [
      { name: "Payments", href: "/admin/payments", icon: "₹" },
    ],
  },
  {
    title: "GROWTH & INSIGHTS",
    items: [
      { name: "Marketing", href: "/admin/marketing", icon: "↗" },
      { name: "Analytics", href: "/admin/analytics", icon: "▥" },
    ],
  },
  {
    title: "PREFERENCES",
    items: [
      { name: "Settings", href: "/admin/settings", icon: "⚙" },
    ],
  },
];


type BusinessSettings = {
  business_name: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  logo_url: string;
  primary_color: string;
};

const defaultSettings: BusinessSettings = {
  business_name: "Keshri Travels",
  tagline: "TRAVEL MANAGEMENT",
  address: "Danapur Cantt",
  city: "Patna",
  state: "Bihar",
  logo_url: "",
  primary_color: "#EA580C",
};

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentYear, setCurrentYear] = useState<number | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [business, setBusiness] = useState<BusinessSettings>(defaultSettings);

  const loadBusinessSettings = useCallback(async () => {
    const { data, error } = await supabase
      .from("business_settings")
      .select(
        "business_name, tagline, address, city, state, logo_url, primary_color"
      )
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.error("Failed to load business settings:", error.message);
      return;
    }

    if (data) {
      setBusiness({
        business_name: data.business_name || defaultSettings.business_name,
        tagline: data.tagline || defaultSettings.tagline,
        address: data.address || "",
        city: data.city || "",
        state: data.state || "",
        logo_url: data.logo_url || "",
        primary_color: data.primary_color || defaultSettings.primary_color,
      });
    }
  }, []);

  useEffect(() => {
    loadBusinessSettings();

    const handleSettingsUpdate = () => {
      loadBusinessSettings();
    };

  
  setCurrentYear(new Date().getFullYear());


    window.addEventListener(
      "business-settings-updated",
      handleSettingsUpdate
    );

    const channel = supabase
      .channel("business-settings-sidebar")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "business_settings",
          filter: "id=eq.1",
        },
        () => {
          loadBusinessSettings();
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener(
        "business-settings-updated",
        handleSettingsUpdate
      );

      supabase.removeChannel(channel);
    };
  }, [loadBusinessSettings]);

  const isActive = (href: string) => {
    if (href === "/admin/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const logout = async () => {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout failed:", error.message);
      setLoggingOut(false);
      return;
    }

    router.replace("/admin/login");
  };

  const closeMobile = () => setMobileOpen(false);

  const brandColor = business.primary_color || "#EA580C";
  const businessInitial =
    business.business_name?.trim().charAt(0).toUpperCase() || "B";

  const location = [
    business.city,
    business.state,
  ].filter(Boolean).join(", ");

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex h-full flex-col bg-[#101827] text-white">

      {/* BRAND */}
      <div className="flex h-[82px] shrink-0 items-center gap-3 border-b border-white/[0.07] px-6">

        {business.logo_url ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white">
            <img
              src={business.logo_url}
              alt={business.business_name}
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl font-black text-white shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${brandColor}, ${brandColor}CC)`,
            }}
          >
            {businessInitial}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-extrabold tracking-[0.04em]">
            {business.business_name}
            <span style={{ color: brandColor }}>.</span>
          </h1>

          <p className="mt-0.5 truncate text-[9px] font-semibold tracking-[0.15em] text-slate-400">
            {business.tagline || "TRAVEL MANAGEMENT"}
          </p>
        </div>

        {mobile && (
          <button
            onClick={closeMobile}
            className="ml-auto rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close menu"
          >
            ✕
          </button>
        )}
      </div>

      {/* QUICK CREATE */}
      <div className="shrink-0 px-4 pt-6">
        <Link
          href="/admin/bookings"
          onClick={mobile ? closeMobile : undefined}
          className="group flex items-center justify-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5"
          style={{
            background: `linear-gradient(90deg, ${brandColor}, ${brandColor}DD)`,
            boxShadow: `0 8px 20px ${brandColor}25`,
          }}
        >
          <span className="text-xl leading-none">+</span>
          Create New Booking
        </Link>
      </div>

      {/* NAVIGATION */}
      <nav className="mt-8 flex-1 space-y-8 overflow-y-auto px-4 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:w-0">
        {navigation.map((group) => (
          <div key={group.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.18em] text-slate-500">
              {group.title}
            </p>

            <div className="space-y-1.5">
              {group.items.map((item) => {
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={mobile ? closeMobile : undefined}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-medium transition-all duration-200 ${
                      active
                        ? "text-white"
                        : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                    }`}
                    style={
                      active
                        ? { backgroundColor: `${brandColor}25` }
                        : undefined
                    }
                  >
                    {active && (
                      <span
                        className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full"
                        style={{ backgroundColor: brandColor }}
                      />
                    )}

                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg transition"
                      style={
                        active
                          ? {
                              backgroundColor: `${brandColor}25`,
                              color: brandColor,
                            }
                          : undefined
                      }
                    >
                      {item.icon}
                    </span>

                    <span className="flex-1">{item.name}</span>

                    {active && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: brandColor }}
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* BUSINESS INFORMATION */}
      <div className="mx-4 mb-4 shrink-0 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />

          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Business Location
          </span>
        </div>

        <p className="mt-3 truncate text-sm font-bold text-white">
          {business.address || "Address not added"}
        </p>

        <p className="mt-1 truncate text-xs text-slate-400">
          {location || "Location not added"}
          {location ? ", India" : ""}
        </p>
      </div>

      {/* FOOTER */}
      <div className="shrink-0 border-t border-white/[0.07] p-4">
        <div className="flex items-center gap-3">

          {business.logo_url ? (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white">
              <img
                src={business.logo_url}
                alt={business.business_name}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold"
              style={{
                borderColor: `${brandColor}55`,
                backgroundColor: `${brandColor}20`,
                color: brandColor,
              }}
            >
              {businessInitial}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">
              {business.business_name}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Administrator
            </p>
          </div>

          <button
            onClick={logout}
            disabled={loggingOut}
            title="Sign out"
            className="rounded-lg p-2.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
          >
            ↪
          </button>
        </div>

        <p className="mt-4 truncate text-center text-[9px] tracking-wider text-slate-600">
          {(business.business_name || "Keshri Travels").toUpperCase()} © {currentYear ?? ""}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* MOBILE HEADER */}
      <header className="sticky top-0 z-40 flex h-[68px] items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm lg:hidden">
        <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-3">

          {business.logo_url ? (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
              <img
                src={business.logo_url}
                alt={business.business_name}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-black text-white"
              style={{ backgroundColor: brandColor }}
            >
              {businessInitial}
            </div>
          )}

          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-wide text-[#101827]">
              {business.business_name}
            </p>

            <p className="text-[9px] font-semibold tracking-widest text-slate-400">
              ADMIN PORTAL
            </p>
          </div>
        </Link>

        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-700 transition hover:bg-slate-50"
        >
          ☰
        </button>
      </header>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close navigation overlay"
            onClick={closeMobile}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
          />

          <aside className="absolute inset-y-0 left-0 w-[290px] max-w-[85vw] shadow-2xl">
            <SidebarContent mobile />
          </aside>
        </div>
      )}

      {/* DESKTOP SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] flex-col border-r border-white/[0.06] bg-[#101827] lg:flex">
        <SidebarContent />
      </aside>
    </>
  );
}

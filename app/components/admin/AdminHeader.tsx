
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type AdminHeaderProps = {
  title: string;
  onRefresh?: () => void;
  refreshing?: boolean;
};

export default function AdminHeader({
  title,
  onRefresh,
  refreshing = false,
}: AdminHeaderProps) {
  const [businessName, setBusinessName] = useState("Loading...");

  useEffect(() => {
    let isMounted = true;

    async function loadBusinessName() {
      const { data, error } = await supabase
        .from("business_settings")
        .select("business_name")
        .single();

      if (!isMounted) return;

      if (!error && data?.business_name) {
        setBusinessName(data.business_name);
      } else {
        setBusinessName("Business");
      }
    }

    loadBusinessName();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <header
      className="
        sticky top-16 z-30
        w-full
        border-b border-slate-200/80
        bg-white/95 backdrop-blur-xl
        lg:top-0
      "
    >
      <div
        className="
          mx-auto flex w-full max-w-[1800px]
          flex-col gap-3
          px-4 py-3
          sm:flex-row sm:items-center sm:justify-between
          sm:gap-4 sm:px-6 sm:py-4
          lg:px-8
          xl:px-10
        "
      >
        {/* Page Information */}
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />

            <p className="truncate text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 sm:text-xs">
              {businessName}
            </p>

            <span className="shrink-0 text-slate-300">/</span>

            <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-indigo-500 sm:text-xs">
              {title}
            </p>
          </div>

          <h2 className="mt-1 truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl lg:text-2xl">
            {title}
          </h2>
        </div>

        {/* Actions */}
        <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
          {/* <div className="flex min-w-0 items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>

            <span className="truncate text-xs font-semibold text-emerald-700">
              System Active
            </span>
          </div> */}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label={refreshing ? "Refreshing data" : "Refresh data"}
              className="
                inline-flex shrink-0 items-center justify-center gap-2
                rounded-xl border border-slate-200
                bg-white px-3 py-2.5
                text-xs font-bold text-slate-700
                shadow-sm
                transition-all duration-200
                hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700
                active:scale-95
                disabled:cursor-not-allowed disabled:opacity-50
                sm:px-4 sm:text-sm
              "
            >
              <svg
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 11a8.1 8.1 0 0 0-14.9-4M4 4v4h4" />
                <path d="M4 13a8.1 8.1 0 0 0 14.9 4M20 20v-4h-4" />
              </svg>

              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

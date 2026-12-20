
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminSidebar from "@/app/components/admin/AdminSidebar";
import { supabase } from "../../lib/supabase";

type Booking = {
  id: string;
  customer_name: string;
  customer_phone: string;
  booking_type: "Flight" | "Bus";
  origin: string;
  destination: string;
  travel_date: string;
  booking_amount: number;
  customer_paid: number;
  provider_cost: number;
  commission_amount: number;
  booking_status: string;
  payment_status: string;
  created_at: string;
};

type Transaction = {
  id: string;
  booking_id: string;
  transaction_type: "payment" | "refund" | "opening_balance";
  amount: number;
  created_at: string;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const formatDate = (value: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getLocalDateString = (date: Date) => {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

// Convert a local date input into an ISO timestamp.
const getStartOfDayISO = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 0, 0, 0).toISOString();
};

const getNextDayISO = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day + 1, 0, 0, 0).toISOString();
};

export default function ReportsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportToday, setReportToday] = useState("");

  const [datesInitialized, setDatesInitialized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Initialize dates after mounting to avoid hydration/prerender warnings.
  useEffect(() => {
    const today = getLocalDateString(new Date());

    setReportToday(today);
    setStartDate(`${today.slice(0, 7)}-01`);
    setEndDate(today);
    setDatesInitialized(true);
  }, []);

  const loadReports = useCallback(async () => {
    if (!datesInitialized) return;

    setLoading(true);
    setError("");

    try {
      let bookingQuery = supabase
        .from("bookings")
        .select(
          "id, customer_name, customer_phone, booking_type, origin, destination, travel_date, booking_amount, customer_paid, provider_cost, commission_amount, booking_status, payment_status, created_at"
        )
        .order("created_at", { ascending: false });

      if (startDate) {
        bookingQuery = bookingQuery.gte(
          "created_at",
          getStartOfDayISO(startDate)
        );
      }

      if (endDate) {
        bookingQuery = bookingQuery.lt(
          "created_at",
          getNextDayISO(endDate)
        );
      }

      const { data: bookingData, error: bookingError } =
        await bookingQuery;

      if (bookingError) throw bookingError;

      const bookingList = (bookingData || []) as Booking[];

      if (bookingList.length > 0) {
        const bookingIds = bookingList.map((booking) => booking.id);

        const { data: transactionData, error: transactionError } =
          await supabase
            .from("payment_transactions")
            .select(
              "id, booking_id, transaction_type, amount, created_at"
            )
            .in("booking_id", bookingIds);

        if (transactionError) throw transactionError;

        setTransactions((transactionData || []) as Transaction[]);
      } else {
        setTransactions([]);
      }

      setBookings(bookingList);
    } catch (err) {
      console.error("Reports loading error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load reports. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, datesInitialized]);

  useEffect(() => {
    if (datesInitialized) {
      loadReports();
    }
  }, [datesInitialized, loadReports]);

  // Group payments and refunds by booking.
  const transactionMap = useMemo(() => {
    const map = new Map<
      string,
      { payments: number; refunds: number }
    >();

    transactions.forEach((transaction) => {
      const current = map.get(transaction.booking_id) || {
        payments: 0,
        refunds: 0,
      };

      const amount = Number(transaction.amount || 0);

      if (
        transaction.transaction_type === "payment" ||
        transaction.transaction_type === "opening_balance"
      ) {
        current.payments += amount;
      }

      if (transaction.transaction_type === "refund") {
        current.refunds += amount;
      }

      map.set(transaction.booking_id, current);
    });

    return map;
  }, [transactions]);

  const getBookingFinancials = useCallback(
    (booking: Booking) => {
      const bookingAmount = Number(booking.booking_amount || 0);
      const providerCost = Number(booking.provider_cost || 0);

      const transactionTotals = transactionMap.get(booking.id);

      const payments = transactionTotals
        ? transactionTotals.payments
        : Number(booking.customer_paid || 0);

      const refunds = transactionTotals?.refunds || 0;

      const netCollection = Math.max(0, payments - refunds);

      const fullyRefunded =
        bookingAmount > 0 && refunds >= bookingAmount;

      const outstanding =
        booking.booking_status === "Cancelled" || fullyRefunded
          ? 0
          : Math.max(0, bookingAmount - netCollection);

      // Fully refunded tickets earn zero commission.
      // Cancellation alone does not automatically mean a refund.
      const commission = fullyRefunded
        ? 0
        : Number(booking.commission_amount || 0);

      return {
        bookingAmount,
        providerCost,
        payments,
        refunds,
        netCollection,
        outstanding,
        commission,
        fullyRefunded,
      };
    },
    [transactionMap]
  );

  // Main statistics.
  const stats = useMemo(() => {
    const totalBookings = bookings.length;

    const bookingValue = bookings.reduce(
      (sum, booking) =>
        sum + getBookingFinancials(booking).bookingAmount,
      0
    );

    const collections = bookings.reduce(
      (sum, booking) =>
        sum + getBookingFinancials(booking).netCollection,
      0
    );

    const pendingAmount = bookings.reduce(
      (sum, booking) =>
        sum + getBookingFinancials(booking).outstanding,
      0
    );

    const totalRefunds = bookings.reduce(
      (sum, booking) =>
        sum + getBookingFinancials(booking).refunds,
      0
    );

    const providerCost = bookings.reduce(
      (sum, booking) =>
        sum + getBookingFinancials(booking).providerCost,
      0
    );

    const commission = bookings.reduce(
      (sum, booking) =>
        sum + getBookingFinancials(booking).commission,
      0
    );

    const completedBookings = bookings.filter(
      (booking) => booking.booking_status === "Completed"
    ).length;

    const cancelledBookings = bookings.filter(
      (booking) => booking.booking_status === "Cancelled"
    ).length;

    const activeBookings = bookings.filter(
      (booking) =>
        booking.booking_status !== "Cancelled" &&
        booking.booking_status !== "Completed"
    ).length;

    return {
      totalBookings,
      bookingValue,
      collections,
      pendingAmount,
      totalRefunds,
      providerCost,
      commission,
      completedBookings,
      cancelledBookings,
      activeBookings,
    };
  }, [bookings, getBookingFinancials]);

  // Monthly chart data.
  const monthlyData = useMemo(() => {
    if (!reportToday) return [];

    const [year, month] = reportToday.split("-").map(Number);

    const months: {
      label: string;
      key: string;
      bookings: number;
      value: number;
      collections: number;
    }[] = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(year, month - 1 - i, 1);

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
      ].join("-");

      months.push({
        key,
        label: date.toLocaleDateString("en-IN", {
          month: "short",
        }),
        bookings: 0,
        value: 0,
        collections: 0,
      });
    }

    bookings.forEach((booking) => {
      const date = new Date(booking.created_at);

      if (Number.isNaN(date.getTime())) return;

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
      ].join("-");

      const monthData = months.find((item) => item.key === key);

      if (monthData) {
        const financials = getBookingFinancials(booking);

        monthData.bookings += 1;
        monthData.value += financials.bookingAmount;
        monthData.collections += financials.netCollection;
      }
    });

    return months;
  }, [bookings, getBookingFinancials, reportToday]);

  const maxMonthlyValue = Math.max(
    ...monthlyData.map((month) => month.value),
    1
  );

  // Booking type analysis.
  const flightBookings = bookings.filter(
    (booking) => booking.booking_type === "Flight"
  );

  const busBookings = bookings.filter(
    (booking) => booking.booking_type === "Bus"
  );

  const flightValue = flightBookings.reduce(
    (sum, booking) =>
      sum + Number(booking.booking_amount || 0),
    0
  );

  const busValue = busBookings.reduce(
    (sum, booking) =>
      sum + Number(booking.booking_amount || 0),
    0
  );

  const bookingTypes = [
    {
      label: "Flight Bookings",
      count: flightBookings.length,
      value: flightValue,
      color: "bg-orange-500",
      icon: "✈",
    },
    {
      label: "Bus Bookings",
      count: busBookings.length,
      value: busValue,
      color: "bg-blue-500",
      icon: "🚌",
    },
  ];

  // Booking status analysis.
  const statusData = [
    {
      label: "Pending",
      count: bookings.filter(
        (booking) => booking.booking_status === "Pending"
      ).length,
      color: "bg-amber-500",
    },
    {
      label: "Booked",
      count: bookings.filter(
        (booking) => booking.booking_status === "Booked"
      ).length,
      color: "bg-blue-500",
    },
    {
      label: "Completed",
      count: stats.completedBookings,
      color: "bg-emerald-500",
    },
    {
      label: "Cancelled",
      count: stats.cancelledBookings,
      color: "bg-rose-500",
    },
  ];

  const maxStatusCount = Math.max(
    ...statusData.map((item) => item.count),
    1
  );

  const handleAllTime = () => {
    setStartDate("");
    setEndDate("");
  };

  const handleThisMonth = () => {
    if (!reportToday) return;

    setStartDate(`${reportToday.slice(0, 7)}-01`);
    setEndDate(reportToday);
  };

  return (
    <div className="min-h-screen bg-[#f3f5fa]">
      <AdminSidebar />

      <main className="min-h-screen lg:ml-[270px]">
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 px-5 py-5 backdrop-blur-2xl sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-600">
                  Keshri Travels · Business Intelligence
                </p>
              </div>

              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Reports & Analytics
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Monitor revenue, bookings and business performance.
              </p>
            </div>

            <button
              onClick={loadReports}
              disabled={loading || !datesInitialized}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:-translate-y-0.5 hover:bg-orange-600 disabled:opacity-50"
            >
              <span className="text-lg">↻</span>
              {loading ? "Refreshing..." : "Refresh Reports"}
            </button>
          </div>
        </header>

        <div className="space-y-7 p-5 sm:p-8">
          {/* Date filters */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-lg text-orange-600">
                    ◷
                  </div>

                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Report Period
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Filter bookings by their creation date
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-500">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 sm:w-auto"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-500">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 sm:w-auto"
                  />
                </div>

                <button
                  onClick={handleThisMonth}
                  className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-bold text-orange-700 transition hover:bg-orange-100"
                >
                  This Month
                </button>

                <button
                  onClick={handleAllTime}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  All Time
                </button>
              </div>
            </div>
          </section>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <span className="text-lg">!</span>
              <div>
                <p className="font-bold">Unable to load reports</p>
                <p className="mt-1">{error}</p>
              </div>
            </div>
          )}

          {/* Main KPI cards */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Business Overview
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Key performance indicators
                </p>
              </div>

              <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-500">
                {bookings.length} records
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                title="Total Bookings"
                value={stats.totalBookings.toLocaleString("en-IN")}
                subtitle={`${stats.activeBookings} active bookings`}
                icon="▣"
                color="orange"
              />

              <MetricCard
                title="Booking Value"
                value={formatCurrency(stats.bookingValue)}
                subtitle="Total booking amount"
                icon="₹"
                color="blue"
              />

              <MetricCard
                title="Customer Collections"
                value={formatCurrency(stats.collections)}
                subtitle="Net received after refunds"
                icon="↗"
                color="green"
              />

              <MetricCard
                title="Pending Balance"
                value={formatCurrency(stats.pendingAmount)}
                subtitle="Outstanding on non-cancelled bookings"
                icon="◷"
                color="purple"
              />
            </div>
          </section>

          {/* Financial summary */}
          <section>
            <div className="mb-4">
              <h2 className="text-base font-extrabold text-slate-900">
                Financial Summary
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Commission, provider costs and refunds
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <FinancialCard
                title="Net Commission"
                value={formatCurrency(stats.commission)}
                description="Recorded commission, excluding fully refunded tickets"
                icon="₹"
                color="emerald"
              />

              <FinancialCard
                title="Provider Cost"
                value={formatCurrency(stats.providerCost)}
                description="Total recorded provider cost"
                icon="↗"
                color="blue"
              />

              <FinancialCard
                title="Total Refunds"
                value={formatCurrency(stats.totalRefunds)}
                description="Refund transactions recorded for selected bookings"
                icon="↩"
                color="rose"
              />
            </div>
          </section>

          {/* Monthly chart */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Monthly Booking Performance
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Booking value over the last six calendar months
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-orange-600">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                Booking Value
              </div>
            </div>

            <div className="mt-8 grid grid-cols-6 gap-2 sm:gap-5">
              {monthlyData.map((month) => {
                const height =
                  month.value > 0
                    ? Math.max(
                        6,
                        (month.value / maxMonthlyValue) * 100
                      )
                    : 0;

                return (
                  <div
                    key={month.key}
                    className="flex min-w-0 flex-col items-center"
                  >
                    <div className="flex h-48 w-full items-end justify-center rounded-xl bg-slate-50 px-1 pt-3 sm:px-3">
                      <div
                        title={`${formatCurrency(month.value)} · ${month.bookings} bookings`}
                        className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-orange-600 to-orange-400 transition-all duration-500 hover:from-orange-700 hover:to-orange-500"
                        style={{ height: `${height}%` }}
                      />
                    </div>

                    <p className="mt-3 text-xs font-extrabold text-slate-700">
                      {month.label}
                    </p>

                    <p className="mt-1 text-center text-[10px] text-slate-400 sm:text-xs">
                      {month.bookings} bookings
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Booking type and status */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* Booking type */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-7">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Booking Type Analysis
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Flight and bus business performance
                </p>
              </div>

              <div className="mt-7 space-y-7">
                {bookingTypes.map((item) => {
                  const percentage =
                    stats.bookingValue > 0
                      ? (item.value / stats.bookingValue) * 100
                      : 0;

                  return (
                    <div key={item.label}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 text-xl">
                            {item.icon}
                          </div>

                          <div>
                            <p className="text-sm font-extrabold text-slate-800">
                              {item.label}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {item.count} bookings
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-extrabold text-slate-900">
                            {formatCurrency(item.value)}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-400">
                            {percentage.toFixed(1)}%
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${item.color} transition-all duration-500`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-7 rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Total Booking Value
                </p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {formatCurrency(stats.bookingValue)}
                </p>
              </div>
            </div>

            {/* Booking status */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-7">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Booking Status
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Status distribution for selected bookings
                </p>
              </div>

              <div className="mt-7 space-y-6">
                {statusData.map((item) => (
                  <div key={item.label}>
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${item.color}`}
                        />
                        <span className="text-sm font-semibold text-slate-700">
                          {item.label}
                        </span>
                      </div>

                      <span className="text-sm font-extrabold text-slate-900">
                        {item.count}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${item.color} transition-all duration-500`}
                        style={{
                          width: `${(item.count / maxStatusCount) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                  <p className="text-xs font-bold text-emerald-700">
                    Completed
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-emerald-800">
                    {stats.completedBookings}
                  </p>
                </div>

                <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
                  <p className="text-xs font-bold text-rose-700">
                    Cancelled
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-rose-800">
                    {stats.cancelledBookings}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Recent bookings */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/30">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Recent Bookings
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Latest bookings in the selected report period
                </p>
              </div>

              <span className="w-fit rounded-full bg-orange-50 px-3 py-1.5 text-xs font-extrabold text-orange-600">
                {bookings.length} records
              </span>
            </div>

            {loading ? (
              <div className="p-14 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-100 border-t-orange-500" />
                <p className="mt-4 text-sm font-medium text-slate-500">
                  Loading reports...
                </p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="p-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">
                  ▣
                </div>

                <h3 className="mt-4 text-sm font-extrabold text-slate-800">
                  No bookings found
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Try selecting a different date range.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-4">Customer</th>
                      <th className="px-6 py-4">Journey</th>
                      <th className="px-6 py-4">Type</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4">Commission</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Created</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {bookings.slice(0, 10).map((booking) => {
                      const financials =
                        getBookingFinancials(booking);

                      return (
                        <tr
                          key={booking.id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="px-6 py-4">
                            <p className="text-sm font-extrabold text-slate-800">
                              {booking.customer_name}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {booking.customer_phone}
                            </p>
                          </td>

                          <td className="px-6 py-4">
                            <p className="text-sm font-bold text-slate-700">
                              {booking.origin} → {booking.destination}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Travel: {formatDate(booking.travel_date)}
                            </p>
                          </td>

                          <td className="px-6 py-4">
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600">
                              {booking.booking_type}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-sm font-extrabold text-slate-800">
                            {formatCurrency(financials.bookingAmount)}
                          </td>

                          <td className="px-6 py-4 text-sm font-extrabold text-emerald-700">
                            {formatCurrency(financials.commission)}
                          </td>

                          <td className="px-6 py-4">
                            <StatusBadge status={booking.booking_status} />
                          </td>

                          <td className="px-6 py-4 text-xs font-medium text-slate-500">
                            {formatDate(booking.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && bookings.length > 10 && (
              <div className="border-t border-slate-100 px-6 py-4 text-xs font-medium text-slate-500">
                Showing 10 of {bookings.length} bookings.
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="flex flex-col gap-2 border-t border-slate-200 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-semibold">
              Keshri Travels · Reports & Analytics
            </p>
            <p>Data sourced from your Supabase database</p>
          </footer>
        </div>
      </main>
    </div>
  );
}

// KPI Card
function MetricCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  color: "orange" | "blue" | "green" | "purple";
}) {
  const styles = {
    orange: "bg-orange-50 text-orange-600",
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    purple: "bg-violet-50 text-violet-600",
  };

  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-xl hover:shadow-slate-200/60">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold ${styles[color]}`}
        >
          {icon}
        </div>
      </div>

      <h3 className="mt-6 break-words text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
        {value}
      </h3>

      <p className="mt-2 text-xs font-medium text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

// Financial Card
function FinancialCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: string;
  description: string;
  icon: string;
  color: "emerald" | "blue" | "rose";
}) {
  const styles = {
    emerald: {
      icon: "bg-emerald-50 text-emerald-600",
      value: "text-emerald-700",
    },
    blue: {
      icon: "bg-blue-50 text-blue-600",
      value: "text-blue-700",
    },
    rose: {
      icon: "bg-rose-50 text-rose-600",
      value: "text-rose-700",
    },
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/50">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg font-extrabold ${styles[color].icon}`}
        >
          {icon}
        </div>

        <h3 className="text-sm font-extrabold text-slate-800">
          {title}
        </h3>
      </div>

      <p
        className={`mt-6 break-words text-2xl font-extrabold tracking-tight ${styles[color].value}`}
      >
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        {description}
      </p>
    </div>
  );
}

// Booking Status Badge
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: "bg-amber-50 text-amber-700 border-amber-100",
    Booked: "bg-blue-50 text-blue-700 border-blue-100",
    Completed: "bg-emerald-50 text-emerald-700 border-emerald-100",
    Cancelled: "bg-rose-50 text-rose-700 border-rose-100",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${
        styles[status] || "bg-slate-50 text-slate-600 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}

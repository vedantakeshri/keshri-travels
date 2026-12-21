
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import AdminSidebar from "@/app/components/admin/AdminSidebar";
import AdminHeader from "@/app/components/admin/AdminHeader";

type Enquiry = {
  id: string;
  name: string;
  phone: string;
  service: string;
  message: string | null;
  status: string;
  follow_up_at: string | null;
  created_at: string;
  customer_id: string | null;
};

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
  payment_status: "Pending" | "Partial" | "Paid" | "Refunded";
  booking_status: string;
  created_at: string;
};

type PaymentTransaction = {
  id: string;
  booking_id: string;
  transaction_type: "payment" | "refund" | "opening_balance";
  amount: number;
  created_at: string;
};

const statuses = [
  "New",
  "Contacted",
  "Confirmed",
  "Completed",
  "Cancelled",
];

const statusStyles: Record<string, string> = {
  New: "bg-blue-50 text-blue-700 ring-blue-600/20",
  Contacted: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Confirmed: "bg-violet-50 text-violet-700 ring-violet-600/20",
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Cancelled: "bg-red-50 text-red-700 ring-red-600/20",
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getWhatsAppLink(phone: string, message?: string) {
  const digits = phone.replace(/\D/g, "");
  const number = digits.length === 10 ? `91${digits}` : digits;

  return `https://wa.me/${number}${
    message ? `?text=${encodeURIComponent(message)}` : ""
  }`;
}

export default function AdminDashboard() {
  const router = useRouter();

  const [customerActionId, setCustomerActionId] = useState<string | null>(
    null
  );

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [serviceFilter, setServiceFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [today, setToday] = useState("");

  const loadDashboard = useCallback(async () => {
    setError("");
    setRefreshing(true);

    const [
      enquiryResult,
      bookingResult,
      transactionResult,
    ] = await Promise.all([
      supabase
        .from("enquiries")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("bookings")
        .select(
          "id, customer_name, customer_phone, booking_type, origin, destination, travel_date, booking_amount, customer_paid, provider_cost, commission_amount, payment_status, booking_status, created_at"
        )
        .order("created_at", { ascending: false }),

      supabase
        .from("payment_transactions")
        .select("id, booking_id, transaction_type, amount, created_at")
        .order("created_at", { ascending: false }),
    ]);

    if (enquiryResult.error) {
      setError(`Enquiries: ${enquiryResult.error.message}`);
    } else {
      setEnquiries((enquiryResult.data || []) as Enquiry[]);
    }

    if (bookingResult.error) {
      setError((current) =>
        current
          ? `${current} | Bookings: ${bookingResult.error.message}`
          : `Bookings: ${bookingResult.error.message}`
      );
    } else {
      setBookings((bookingResult.data || []) as Booking[]);
    }

    if (transactionResult.error) {
      setError((current) =>
        current
          ? `${current} | Transactions: ${transactionResult.error.message}`
          : `Transactions: ${transactionResult.error.message}`
      );
    } else {
      setTransactions(
        (transactionResult.data || []) as PaymentTransaction[]
      );
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    let active = true;

    const initialise = async () => {
      const { data, error: authError } = await supabase.auth.getUser();

      if (!active) return;

      if (authError || !data.user) {
        router.replace("/admin/login");
        return;
      }

      setToday(dateKey(new Date()));
      await loadDashboard();
    };

    initialise();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/admin/login");
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router, loadDashboard]);

  async function updateEnquiry(
    id: string,
    updates: Partial<Pick<Enquiry, "status" | "follow_up_at">>
  ) {
    setUpdatingId(id);
    setError("");

    const { error } = await supabase
      .from("enquiries")
      .update(updates)
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      setEnquiries((current) =>
        current.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        )
      );
    }

    setUpdatingId(null);
  }

  async function createOrLinkCustomer(item: Enquiry) {
    if (customerActionId) return;

    if (item.customer_id) {
      alert("This enquiry is already linked to a customer.");
      return;
    }

    setCustomerActionId(item.id);
    setError("");

    let newCustomerId: string | null = null;

    try {
      const cleanPhone = item.phone.trim();
      const cleanName = item.name.trim();

      // Step 1: Find customer with the same phone number
      const { data: existingCustomers, error: searchError } =
        await supabase
          .from("customers")
          .select("id, name, phone")
          .eq("phone", cleanPhone)
          .limit(2);

      if (searchError) throw searchError;

      if (existingCustomers && existingCustomers.length > 1) {
        throw new Error(
          "Multiple customers have this phone number. Please resolve duplicates first."
        );
      }

      let customerId: string;

      if (existingCustomers && existingCustomers.length === 1) {
        const existingCustomer = existingCustomers[0];

        if (
          existingCustomer.name.trim().toLowerCase() !==
          cleanName.toLowerCase()
        ) {
          const confirmed = window.confirm(
            `A customer named "${existingCustomer.name}" already has this phone number. Do you want to link this enquiry to that customer?`
          );

          if (!confirmed) return;
        }

        customerId = existingCustomer.id;
      } else {
        // Step 2: Create a new customer
        const { data: newCustomer, error: insertError } =
          await supabase
            .from("customers")
            .insert({
              name: cleanName,
              phone: cleanPhone,
            })
            .select("id")
            .single();

        if (insertError) throw insertError;

        customerId = newCustomer.id;
        newCustomerId = customerId;
      }

      // Step 3: Link enquiry to customer
      const { error: linkError } = await supabase
        .from("enquiries")
        .update({ customer_id: customerId })
        .eq("id", item.id)
        .is("customer_id", null);

      if (linkError) throw linkError;

      // Step 4: Update local dashboard
      setEnquiries((current) =>
        current.map((enquiry) =>
          enquiry.id === item.id
            ? { ...enquiry, customer_id: customerId }
            : enquiry
        )
      );

      alert("Customer successfully created/linked!");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to link customer.";

      if (newCustomerId) {
        const { error: cleanupError } = await supabase
          .from("customers")
          .delete()
          .eq("id", newCustomerId);

        if (cleanupError) {
          console.error("Customer cleanup failed:", cleanupError);
        }
      }

      setError(message);
    } finally {
      setCustomerActionId(null);
    }
  }

  const services = useMemo(
    () => [...new Set(enquiries.map((item) => item.service))],
    [enquiries]
  );

  // ==========================================
  // ENQUIRY STATISTICS
  // ==========================================

  const followUpsDue = enquiries.filter((item) => {
    if (!today || !item.follow_up_at) return false;
    if (["Completed", "Cancelled"].includes(item.status)) return false;

    return item.follow_up_at.slice(0, 10) <= today;
  });

  const confirmedCount = enquiries.filter(
    (item) => item.status === "Confirmed"
  ).length;

  const newCount = enquiries.filter(
    (item) => item.status === "New"
  ).length;

  const filteredEnquiries = enquiries.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(query) ||
      item.phone.includes(search) ||
      (item.message || "").toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    const matchesService =
      serviceFilter === "All" || item.service === serviceFilter;

    return matchesSearch && matchesStatus && matchesService;
  });

  // ==========================================
  // DAILY INSIGHTS
  // ==========================================

  const todaysBookings = bookings.filter(
    (item) =>
      today && dateKey(new Date(item.created_at)) === today
  );

  const todaysEnquiries = enquiries.filter(
    (item) =>
      today && dateKey(new Date(item.created_at)) === today
  );

  const todaysTransactions = transactions.filter(
    (item) =>
      today && dateKey(new Date(item.created_at)) === today
  );

  // Today's booking value
  const todaysBookingValue = todaysBookings.reduce((sum, item) => {
    const isRefunded = item.payment_status === "Refunded";
    const isCancelled =
      item.booking_status?.toLowerCase() === "cancelled";

    if (isRefunded || isCancelled) return sum;

    return sum + Number(item.booking_amount || 0);
  }, 0);

  // Today's collection = payments + opening balance - refunds
  const todaysCollection = todaysTransactions.reduce((sum, item) => {
    if (
      item.transaction_type === "payment" ||
      item.transaction_type === "opening_balance"
    ) {
      return sum + Number(item.amount || 0);
    }

    if (item.transaction_type === "refund") {
      return sum - Number(item.amount || 0);
    }

    return sum;
  }, 0);

  // Commission from bookings created today
  const todaysCommission = todaysBookings.reduce((sum, item) => {
    const isRefunded = item.payment_status === "Refunded";

    return (
      sum +
      (isRefunded ? 0 : Number(item.commission_amount || 0))
    );
  }, 0);

  // ==========================================
  // OVERALL FINANCIAL CALCULATIONS
  // ==========================================

  const totalBookingValue = bookings.reduce((sum, item) => {
    const isRefunded = item.payment_status === "Refunded";
    const isCancelled =
      item.booking_status?.toLowerCase() === "cancelled";

    if (isRefunded || isCancelled) return sum;

    return sum + Number(item.booking_amount || 0);
  }, 0);

  const totalCollection = bookings.reduce(
    (sum, item) => sum + Number(item.customer_paid || 0),
    0
  );

  const totalOutstanding = bookings.reduce((sum, item) => {
    const bookingAmount = Number(item.booking_amount || 0);
    const customerPaid = Number(item.customer_paid || 0);

    const isCancelled =
      item.booking_status?.toLowerCase() === "cancelled";

    if (isCancelled) return sum;

    const outstanding = Math.max(
      bookingAmount - customerPaid,
      0
    );

    return sum + outstanding;
  }, 0);

  const totalCommission = bookings.reduce((sum, item) => {
    const isRefunded = item.payment_status === "Refunded";

    return (
      sum +
      (isRefunded ? 0 : Number(item.commission_amount || 0))
    );
  }, 0);

  const totalProviderCost = bookings.reduce(
    (sum, item) => sum + Number(item.provider_cost || 0),
    0
  );

  const pendingPayments = bookings.filter(
    (item) =>
      item.payment_status === "Pending" ||
      item.payment_status === "Partial"
  );

  const flightCount = bookings.filter(
    (item) => item.booking_type === "Flight"
  ).length;

  const busCount = bookings.filter(
    (item) => item.booking_type === "Bus"
  ).length;

  // ==========================================
  // MONTHLY COLLECTION CHART
  // ==========================================

  const [monthlyCollection, setMonthlyCollection] = useState<
    {
      key: string;
      label: string;
      amount: number;
    }[]
  >([]);

  useEffect(() => {
    if (!today) return;

    const currentDate = new Date();

    const months: {
      key: string;
      label: string;
      amount: number;
    }[] = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - i,
        1
      );

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      months.push({
        key,
        label: date.toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit",
        }),
        amount: 0,
      });
    }

    transactions.forEach((transaction) => {
      const transactionDate = new Date(transaction.created_at);

      const key = `${transactionDate.getFullYear()}-${String(
        transactionDate.getMonth() + 1
      ).padStart(2, "0")}`;

      const month = months.find((item) => item.key === key);

      if (!month) return;

      if (
        transaction.transaction_type === "payment" ||
        transaction.transaction_type === "opening_balance"
      ) {
        month.amount += Number(transaction.amount || 0);
      } else if (transaction.transaction_type === "refund") {
        month.amount -= Number(transaction.amount || 0);
      }
    });

    setMonthlyCollection(months);
  }, [transactions, today]);

  const maxMonthlyCollection = Math.max(
    ...monthlyCollection.map((item) => item.amount),
    1
  );

  const recentBookings = bookings.slice(0, 5);

  // ==========================================
  // STATISTICS CARDS
  // ==========================================

  const enquiryStats = [
    {
      label: "Total enquiries",
      value: enquiries.length,
      icon: "◫",
      color: "bg-blue-50 text-blue-700",
      note: "All customer enquiries",
    },
    {
      label: "New enquiries",
      value: newCount,
      icon: "✦",
      color: "bg-orange-50 text-orange-700",
      note: "Waiting for response",
    },
    {
      label: "Confirmed",
      value: confirmedCount,
      icon: "✓",
      color: "bg-emerald-50 text-emerald-700",
      note: "Confirmed customers",
    },
    {
      label: "Follow-ups due",
      value: followUpsDue.length,
      icon: "◷",
      color: "bg-violet-50 text-violet-700",
      note: "Due today or overdue",
    },
  ];

  const financialStats = [
    {
      label: "Total booking value",
      value: money(totalBookingValue),
      icon: "✈",
      color: "bg-blue-50 text-blue-700",
      note: `${bookings.length} total bookings`,
    },
    {
      label: "Net collection",
      value: money(totalCollection),
      icon: "₹",
      color: "bg-emerald-50 text-emerald-700",
      note: "Net customer payments",
    },
    {
      label: "Outstanding balance",
      value: money(totalOutstanding),
      icon: "◷",
      color: "bg-orange-50 text-orange-700",
      note: `${pendingPayments.length} pending / partial`,
    },
    {
      label: "Total commission",
      value: money(totalCommission),
      icon: "↗",
      color: "bg-violet-50 text-violet-700",
      note: "Recorded booking commission",
    },
  ];

  // ==========================================
  // DAILY INSIGHT CARDS
  // ==========================================

  const dailyInsightStats = [
    {
      label: "Bookings today",
      value: String(todaysBookings.length),
      icon: "✈",
      color: "bg-blue-50 text-blue-700",
      note: "New bookings created today",
    },
    {
      label: "Booking value today",
      value: money(todaysBookingValue),
      icon: "₹",
      color: "bg-indigo-50 text-indigo-700",
      note: "Excluding cancelled and refunded bookings",
    },
    {
      label: "Net collection today",
      value: money(todaysCollection),
      icon: "↗",
      color: "bg-emerald-50 text-emerald-700",
      note: "Payments minus refunds today",
    },
    {
      label: "Commission today",
      value: money(todaysCommission),
      icon: "◈",
      color: "bg-violet-50 text-violet-700",
      note: "Recorded commission on today's bookings",
    },
    {
      label: "New enquiries today",
      value: String(todaysEnquiries.length),
      icon: "✦",
      color: "bg-orange-50 text-orange-700",
      note: "Customer requests received today",
    },
    {
      label: "Follow-ups due",
      value: String(followUpsDue.length),
      icon: "◷",
      color: "bg-amber-50 text-amber-700",
      note: "Due today or overdue",
    },
  ];

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <main className="min-h-screen bg-[#f5f6fa] text-slate-800">
      <div className="min-h-screen lg:flex">
        <AdminSidebar />

        <section className="min-w-0 flex-1 lg:ml-64">
          {/* TOP BAR */}
          {/* <header className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur-md lg:top-0 sm:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Keshri Travels / Overview
              </p>
              <h2 className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
                Business Dashboard
              </h2>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={loadDashboard}
                disabled={refreshing}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold transition hover:bg-slate-50 disabled:opacity-50 sm:px-4"
              >
                {refreshing ? "Loading..." : "↻ Refresh"}
              </button>

              
            </div>
          </header> */}

          <AdminHeader
  title="Business Dashboard"
  onRefresh={loadDashboard}
  refreshing={refreshing}
/>

          <div className="mx-auto max-w-[1500px] space-y-7 p-4 sm:p-8">
            {/* ERROR */}
            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* WELCOME */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#101c35] to-[#243e68] p-6 text-white shadow-lg sm:p-8">
              <div className="relative z-10">
                <p className="text-sm font-medium text-blue-200">
                  Welcome to your workspace
                </p>

                <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                  Manage your business smarter.
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
                  Track enquiries, manage bookings, monitor payments and
                  keep your business operations organised in one place.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href="#enquiries"
                    className="inline-flex rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-600"
                  >
                    View enquiries →
                  </a>

                  <a
                    href="/admin/bookings"
                    className="inline-flex rounded-xl border border-white/20 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    Manage bookings →
                  </a>
                </div>
              </div>

              <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
              <div className="pointer-events-none absolute -bottom-32 right-32 h-64 w-64 rounded-full border-[30px] border-orange-400/10" />
            </section>

            {/* ================================== */}
            {/* DAILY INSIGHTS */}
            {/* ================================== */}

            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Daily Insights
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Your business performance for today
                    {today &&
                      ` · ${new Date(
                        `${today}T12:00:00`
                      ).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}`}
                  </p>
                </div>

                <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                  ● Daily overview
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {dailyInsightStats.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-500">
                        {item.label}
                      </p>

                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl font-bold ${item.color}`}
                      >
                        {item.icon}
                      </div>
                    </div>

                    <p className="mt-4 break-words text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                      {loading ? "..." : item.value}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      {item.note}
                    </p>

                    {item.label === "Follow-ups due" && (
                      <a
                        href="#followups"
                        className="mt-3 inline-flex text-xs font-bold text-orange-600 hover:text-orange-700"
                      >
                        View follow-ups →
                      </a>
                    )}
                  </div>
                ))}
              </div>

              {/* DAILY ACTIVITY SUMMARY */}
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-lg text-blue-700">
                      ◫
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">
                        Today's activity
                      </h4>
                      <p className="text-xs text-slate-400">
                        Bookings and enquiries created today
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Flight bookings
                      </p>
                      <p className="mt-2 text-2xl font-black text-blue-700">
                        {loading
                          ? "..."
                          : todaysBookings.filter(
                              (item) => item.booking_type === "Flight"
                            ).length}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Bus bookings
                      </p>
                      <p className="mt-2 text-2xl font-black text-orange-600">
                        {loading
                          ? "..."
                          : todaysBookings.filter(
                              (item) => item.booking_type === "Bus"
                            ).length}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-lg text-orange-700">
                      ◷
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">
                        Action required
                      </h4>
                      <p className="text-xs text-slate-400">
                        Things that need your attention
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <a
                      href="#followups"
                      className="flex items-center justify-between rounded-xl bg-orange-50 p-3 transition hover:bg-orange-100"
                    >
                      <span className="text-sm font-semibold text-slate-700">
                        Follow-ups due
                      </span>
                      <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-black text-orange-700">
                        {loading ? "..." : followUpsDue.length}
                      </span>
                    </a>

                    <a
                      href="/admin/payments"
                      className="flex items-center justify-between rounded-xl bg-amber-50 p-3 transition hover:bg-amber-100"
                    >
                      <span className="text-sm font-semibold text-slate-700">
                        Pending / partial payments
                      </span>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-black text-amber-700">
                        {loading ? "..." : pendingPayments.length}
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* FINANCIAL OVERVIEW */}
            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Financial overview
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Your booking and payment performance
                  </p>
                </div>

                <a
                  href="/admin/payments"
                  className="rounded-xl bg-[#101c35] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700"
                >
                  Manage payments →
                </a>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {financialStats.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-500">
                        {item.label}
                      </p>

                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${item.color}`}
                      >
                        {item.icon}
                      </div>
                    </div>

                    <p className="mt-4 break-words text-2xl font-black tracking-tight text-slate-900">
                      {loading ? "..." : item.value}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      {item.note}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* BOOKING SUMMARY */}
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Total bookings</p>
                <p className="mt-2 text-3xl font-black text-slate-900">
                  {loading ? "..." : bookings.length}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  All recorded bookings
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Flight bookings</p>
                <p className="mt-2 text-3xl font-black text-blue-700">
                  {loading ? "..." : flightCount}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Flight reservations
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Bus bookings</p>
                <p className="mt-2 text-3xl font-black text-orange-600">
                  {loading ? "..." : busCount}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Bus reservations
                </p>
              </div>
            </section>

            {/* MONTHLY COLLECTION CHART */}
            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Monthly collection
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Net payments recorded over the last 6 months
                  </p>
                </div>

                <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                  Payment history
                </span>
              </div>

              {loading ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  Loading collection data...
                </p>
              ) : (
                <div className="mt-8">
                  <div className="flex h-56 items-end justify-between gap-2 sm:gap-5">
                    {monthlyCollection.map((month) => {
                      const height =
                        month.amount > 0
                          ? Math.max(
                              (month.amount / maxMonthlyCollection) * 100,
                              5
                            )
                          : 0;

                      return (
                        <div
                          key={month.key}
                          className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                        >
                          <span className="max-w-full truncate text-center text-[10px] font-semibold text-slate-500 sm:text-xs">
                            {money(month.amount)}
                          </span>

                          <div className="flex h-40 w-full items-end justify-center">
                            <div
                              title={`${month.label}: ${money(month.amount)}`}
                              className="w-full max-w-14 rounded-t-lg bg-orange-500 transition-all duration-500 hover:bg-orange-600"
                              style={{ height: `${height}%` }}
                            />
                          </div>

                          <span className="text-xs font-semibold text-slate-500">
                            {month.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* RECENT BOOKINGS */}
            <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Recent bookings
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Latest customer reservations
                  </p>
                </div>

                <a
                  href="/admin/bookings"
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  View all →
                </a>
              </div>

              {loading ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  Loading bookings...
                </p>
              ) : recentBookings.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No bookings available yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {booking.customer_name}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                          {booking.booking_type} · {booking.origin} →{" "}
                          {booking.destination}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Travel date: {formatDate(booking.travel_date)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                        <div>
                          <p className="text-xs text-slate-400">
                            Booking value
                          </p>
                          <p className="font-bold text-slate-900">
                            {money(Number(booking.booking_amount))}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                            booking.payment_status === "Paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : booking.payment_status === "Partial"
                              ? "bg-amber-50 text-amber-700"
                              : booking.payment_status === "Refunded"
                              ? "bg-purple-50 text-purple-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {booking.payment_status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* PENDING PAYMENTS */}
            <section className="overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Pending payments
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Customers with outstanding booking balances
                  </p>
                </div>

                <span className="rounded-full bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">
                  {pendingPayments.length} pending
                </span>
              </div>

              {loading ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  Loading payment records...
                </p>
              ) : pendingPayments.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No pending payments. Great work!
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingPayments.slice(0, 5).map((booking) => {
                    const balance = Math.max(
                      Number(booking.booking_amount || 0) -
                        Number(booking.customer_paid || 0),
                      0
                    );

                    const message = `Hello ${booking.customer_name}, this is Keshri Travels. Your ${booking.booking_type} booking from ${booking.origin} to ${booking.destination} has a pending payment of ${money(balance)}. Please contact us for payment. Thank you.`;

                    return (
                      <div
                        key={booking.id}
                        className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {booking.customer_name}
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            {booking.booking_type} · {booking.origin} →{" "}
                            {booking.destination}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {booking.customer_phone}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div>
                            <p className="text-xs text-slate-400">
                              Outstanding
                            </p>
                            <p className="font-black text-orange-600">
                              {money(balance)}
                            </p>
                          </div>

                          <a
                            href={getWhatsAppLink(
                              booking.customer_phone,
                              message
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            WhatsApp reminder ↗
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {pendingPayments.length > 5 && (
                <div className="border-t border-slate-100 p-4 text-center">
                  <a
                    href="/admin/payments"
                    className="text-sm font-bold text-orange-600 hover:text-orange-700"
                  >
                    View all pending payments →
                  </a>
                </div>
              )}
            </section>

            {/* ENQUIRY OVERVIEW */}
            <section>
              <div className="mb-4">
                <h3 className="text-lg font-bold text-slate-900">
                  Enquiry overview
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Your customer enquiry activity at a glance
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {enquiryStats.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                        {item.label}
                      </p>

                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${item.color}`}
                      >
                        {item.icon}
                      </div>
                    </div>

                    <p className="mt-4 text-3xl font-black tracking-tight text-slate-900">
                      {loading ? "..." : item.value}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {item.note}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* FOLLOW-UP REMINDERS */}
            <section
              id="followups"
              className="rounded-2xl border border-orange-100 bg-orange-50/70 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Follow-up reminders
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Customers whose follow-up date has arrived or passed.
                  </p>
                </div>

                <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
                  {followUpsDue.length} due
                </span>
              </div>

              {followUpsDue.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  You're all caught up. No follow-ups are due.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {followUpsDue.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-orange-100 bg-white p-4"
                    >
                      <p className="font-bold text-slate-900">
                        {item.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {item.service}
                      </p>

                      <p className="mt-2 text-xs font-semibold text-orange-700">
                        Due: {formatDate(item.follow_up_at!)}
                      </p>

                      <a
                        href={getWhatsAppLink(item.phone)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        WhatsApp customer ↗
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ENQUIRIES */}
            <section
              id="enquiries"
              className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"
            >
              <div className="border-b border-slate-100 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Customer enquiries
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      View and manage all customer requests.
                    </p>
                  </div>

                  <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600">
                    {filteredEnquiries.length} records
                  </span>
                </div>

                {/* FILTERS */}
                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="⌕ Search customer, phone or message"
                    className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                  />

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-orange-400"
                  >
                    <option value="All">All statuses</option>
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <select
                    value={serviceFilter}
                    onChange={(e) => setServiceFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-orange-400"
                  >
                    <option value="All">All services</option>
                    {services.map((service) => (
                      <option key={service} value={service}>
                        {service}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* LOADING / EMPTY */}
              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Loading your enquiries...
                </div>
              ) : filteredEnquiries.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                    ▤
                  </div>

                  <h4 className="mt-4 font-bold text-slate-800">
                    No enquiries found
                  </h4>

                  <p className="mt-1 text-sm text-slate-500">
                    Try changing your search or filters.
                  </p>
                </div>
              ) : (
                <>
                  {/* DESKTOP TABLE */}
                  <div className="hidden overflow-x-auto lg:block">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-6 py-4">Customer</th>
                          <th className="px-6 py-4">Service</th>
                          <th className="px-6 py-4">Date</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4">Follow-up</th>
                          <th className="px-6 py-4">Contact</th>
                          <th className="px-6 py-4">Customer</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {filteredEnquiries.map((item) => (
                          <tr
                            key={item.id}
                            className="transition hover:bg-slate-50/80"
                          >
                            <td className="px-6 py-5">
                              <p className="font-bold text-slate-900">
                                {item.name}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                {item.phone}
                              </p>

                              {item.message && (
                                <p
                                  className="mt-2 max-w-xs truncate text-xs text-slate-400"
                                  title={item.message}
                                >
                                  {item.message}
                                </p>
                              )}
                            </td>

                            <td className="px-6 py-5 font-medium text-slate-700">
                              {item.service}
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-slate-500">
                              {formatDate(item.created_at)}
                            </td>

                            <td className="px-6 py-5">
                              <select
                                value={item.status}
                                disabled={updatingId === item.id}
                                onChange={(e) =>
                                  updateEnquiry(item.id, {
                                    status: e.target.value,
                                  })
                                }
                                className={`rounded-full px-3 py-2 text-xs font-bold ring-1 ring-inset outline-none disabled:opacity-50 ${
                                  statusStyles[item.status] ||
                                  "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {statuses.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td className="px-6 py-5">
                              <input
                                type="date"
                                value={
                                  item.follow_up_at
                                    ? item.follow_up_at.slice(0, 10)
                                    : ""
                                }
                                disabled={updatingId === item.id}
                                onChange={(e) =>
                                  updateEnquiry(item.id, {
                                    follow_up_at: e.target.value
                                      ? new Date(
                                          `${e.target.value}T12:00:00`
                                        ).toISOString()
                                      : null,
                                  })
                                }
                                className="w-36 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs outline-none focus:border-orange-400"
                              />
                            </td>

                            <td className="px-6 py-5">
                              <a
                                href={getWhatsAppLink(item.phone)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                              >
                                WhatsApp ↗
                              </a>
                            </td>

                            <td className="px-6 py-5">
                              {item.customer_id ? (
                                <span className="inline-flex rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                                  ✓ Linked
                                </span>
                              ) : (
                                <button
                                  onClick={() =>
                                    createOrLinkCustomer(item)
                                  }
                                  disabled={customerActionId !== null}
                                  className="rounded-lg bg-[#101c35] px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
                                >
                                  {customerActionId === item.id
                                    ? "Processing..."
                                    : "Create / Link"}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* MOBILE + TABLET CARDS */}
                  <div className="grid gap-3 p-4 lg:hidden">
                    {filteredEnquiries.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-2xl border border-slate-200 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-900">
                              {item.name}
                            </h4>

                            <p className="mt-1 text-sm text-slate-500">
                              {item.phone}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${
                              statusStyles[item.status] ||
                              "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-xs text-slate-400">
                              Service
                            </p>
                            <p className="mt-1 font-semibold">
                              {item.service}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Received
                            </p>
                            <p className="mt-1 font-semibold">
                              {formatDate(item.created_at)}
                            </p>
                          </div>
                        </div>

                        {item.message && (
                          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                            {item.message}
                          </p>
                        )}

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-500">
                              Update status
                            </label>

                            <select
                              value={item.status}
                              disabled={updatingId === item.id}
                              onChange={(e) =>
                                updateEnquiry(item.id, {
                                  status: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm"
                            >
                              {statuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-500">
                              Follow-up date
                            </label>

                            <input
                              type="date"
                              value={
                                item.follow_up_at
                                  ? item.follow_up_at.slice(0, 10)
                                  : ""
                              }
                              disabled={updatingId === item.id}
                              onChange={(e) =>
                                updateEnquiry(item.id, {
                                  follow_up_at: e.target.value
                                    ? new Date(
                                        `${e.target.value}T12:00:00`
                                      ).toISOString()
                                    : null,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm"
                            />
                          </div>
                        </div>

                        <a
                          href={getWhatsAppLink(item.phone)}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-4 flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700"
                        >
                          Open WhatsApp chat ↗
                        </a>

                        {item.customer_id ? (
                          <div className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-center text-sm font-bold text-emerald-700">
                            ✓ Customer linked
                          </div>
                        ) : (
                          <button
                            onClick={() =>
                              createOrLinkCustomer(item)
                            }
                            disabled={customerActionId !== null}
                            className="mt-3 w-full rounded-xl bg-[#101c35] px-4 py-3 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50"
                          >
                            {customerActionId === item.id
                              ? "Processing..."
                              : "Create / Link Customer"}
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>

            <footer className="pb-4 text-center text-xs text-slate-400">
              © 2026 Keshri Travels · Danapur Cantt, Patna
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}

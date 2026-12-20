
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import AdminSidebar from "@/app/components/admin/AdminSidebar";

type Booking = {
  id: string;
  customer_name: string;
  customer_phone: string;
  booking_type: "Flight" | "Bus";
  origin: string;
  destination: string;
  travel_date: string;
  departure_time: string | null;
  passenger_count: number;
  operator_name: string | null;
  booking_reference: string | null;
  booking_status: "Pending" | "Booked" | "Cancelled" | "Completed";
  booking_amount: number;
  customer_paid: number;
  provider_cost: number;
  commission_amount: number;
  payment_status: "Pending" | "Partial" | "Paid" | "Refunded";
  notes: string | null;
  created_at: string;
};

type PaymentTransaction = {
  id: string;
  booking_id: string;
  transaction_type: "payment" | "refund" | "opening_balance";
  amount: number;
  created_at: string;
};

const initialForm = {
  customer_name: "",
  customer_phone: "",
  booking_type: "Flight",
  origin: "",
  destination: "",
  travel_date: "",
  departure_time: "",
  passenger_count: "1",
  operator_name: "",
  booking_reference: "",
  booking_amount: "",
  customer_paid: "",
  provider_cost: "",
  commission_amount: "",
  notes: "",
};

const money = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

const labelClass = "mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500";

function getPaymentStatus(amount: number, paid: number) {
  if (amount > 0 && paid >= amount) return "Paid";
  if (paid > 0) return "Partial";
  return "Pending";
}

function normalizePhone(phone: string) {
  let digits = phone.replace(/\D/g, "");

  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }

  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  return digits;
}

function statusStyle(status: string) {
  switch (status) {
    case "Booked":
    case "Paid":
      return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
    case "Pending":
    case "Partial":
      return "bg-amber-50 text-amber-700 ring-amber-600/20";
    case "Cancelled":
    case "Refunded":
      return "bg-rose-50 text-rose-700 ring-rose-600/20";
    case "Completed":
      return "bg-blue-50 text-blue-700 ring-blue-600/20";
    default:
      return "bg-slate-100 text-slate-600 ring-slate-500/20";
  }
}

export default function BookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  // const loadBookings = useCallback(async () => {
  //   setLoading(true);
  //   setError("");

  //   const { data, error } = await supabase
  //     .from("bookings")
  //     .select("*")
  //     .order("created_at", { ascending: false });

  //   if (error) {
  //     setError(error.message);
  //   } else {
  //     setBookings((data || []) as Booking[]);
  //   }

  //   setLoading(false);
  // }, []);

  const loadBookings = useCallback(async () => {
  setLoading(true);
  setError("");

  const [bookingResult, transactionResult] = await Promise.all([
    supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false }),

    supabase
      .from("payment_transactions")
      .select("id, booking_id, transaction_type, amount, created_at")
      .order("created_at", { ascending: false }),
  ]);

  if (bookingResult.error) {
    setError(bookingResult.error.message);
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
}, []);

  useEffect(() => {
    let active = true;

    async function init() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        router.replace("/admin/login");
        return;
      }

      await loadBookings();
    }

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        router.replace("/admin/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadBookings, router]);

  const updateField = (
    field: keyof typeof initialForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };


const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  setError("");
  setSuccess("");

  const amount = Number(form.booking_amount || 0);
  const paid = Number(form.customer_paid || 0);
  const providerCost = Number(form.provider_cost || 0);
  const commission = Number(form.commission_amount || 0);
  const passengers = Number(form.passenger_count);

  const customerName = form.customer_name.trim();
  const customerPhone = normalizePhone(form.customer_phone);

  if (!customerName) {
    setError("Please enter customer name.");
    return;
  }

  if (customerPhone.length !== 10) {
    setError("Please enter a valid 10-digit Indian mobile number.");
    return;
  }

  if (
    !Number.isFinite(amount) ||
    !Number.isFinite(paid) ||
    !Number.isFinite(providerCost) ||
    !Number.isFinite(commission) ||
    amount < 0 ||
    paid < 0 ||
    providerCost < 0 ||
    commission < 0
  ) {
    setError("Please enter valid non-negative payment amounts.");
    return;
  }

  if (paid > amount) {
    setError("Customer paid amount cannot exceed booking amount.");
    return;
  }

  if (!Number.isInteger(passengers) || passengers < 1) {
    setError("Please enter a valid passenger count.");
    return;
  }

  setSaving(true);

  try {
    // 1. Find an existing customer by normalized phone
    const { data: existingCustomers, error: searchError } =
      await supabase
        .from("customers")
        .select("id, name, phone")
        .eq("phone", customerPhone)
        .limit(2);

    if (searchError) throw searchError;

    if (existingCustomers && existingCustomers.length > 1) {
      throw new Error(
        "Multiple customers have this phone number. Resolve the duplicate customer records first."
      );
    }

    let customerId: string;

    if (existingCustomers && existingCustomers.length === 1) {
      const existingCustomer = existingCustomers[0];

      // Avoid linking two different people just because they share a phone.
      if (
        existingCustomer.name.trim().toLowerCase() !==
        customerName.toLowerCase()
      ) {
        throw new Error(
          `This phone number already belongs to ${existingCustomer.name}. Please verify the customer before proceeding.`
        );
      }

      customerId = existingCustomer.id;
    } else {
      // 2. Create a new customer
      const { data: newCustomer, error: customerError } =
        await supabase
          .from("customers")
          .insert({
            name: customerName,
            phone: customerPhone,
          })
          .select("id")
          .single();

      if (customerError) throw customerError;

      customerId = newCustomer.id;
    }

    // 3. Create booking linked to customer
    const payload = {
      customer_id: customerId,
      customer_name: customerName,
      customer_phone: customerPhone,
      booking_type: form.booking_type,
      origin: form.origin.trim(),
      destination: form.destination.trim(),
      travel_date: form.travel_date,
      departure_time: form.departure_time || null,
      passenger_count: passengers,
      operator_name: form.operator_name.trim() || null,
      booking_reference: form.booking_reference.trim() || null,
      booking_amount: amount,
      customer_paid: paid,
      provider_cost: providerCost,
      commission_amount: commission,
      payment_status: getPaymentStatus(amount, paid),
      notes: form.notes.trim() || null,
    };

    const { error: bookingError } = await supabase
      .from("bookings")
      .insert(payload);

    if (bookingError) throw bookingError;

    setSuccess(
      existingCustomers && existingCustomers.length === 1
        ? "Booking added and linked to existing customer."
        : "New customer created and booking added successfully."
    );

    setForm(initialForm);
    setShowForm(false);

    await loadBookings();
  } catch (err: unknown) {
    console.error("Booking creation error:", err);

    setError(
      err instanceof Error
        ? err.message
        : "Something went wrong while creating the booking."
    );
  } finally {
    setSaving(false);
  }
};


  const updateStatus = async (id: string, status: string) => {
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("bookings")
      .update({
        booking_status: status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess("Booking status updated.");
    await loadBookings();
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesStatus =
        filter === "All" || booking.booking_status === filter;

      const matchesType =
        typeFilter === "All" || booking.booking_type === typeFilter;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        booking.customer_name.toLowerCase().includes(query) ||
        booking.customer_phone.includes(query) ||
        (booking.booking_reference || "").toLowerCase().includes(query) ||
        booking.origin.toLowerCase().includes(query) ||
        booking.destination.toLowerCase().includes(query);

      return matchesStatus && matchesType && matchesSearch;
    });
  }, [bookings, filter, typeFilter, search]);

  const stats = useMemo(() => {
    // const pendingPayments = bookings.reduce(
    //   (sum, b) =>
    //     sum +
    //     Math.max(0, Number(b.booking_amount) - Number(b.customer_paid)),
    //   0
    // );

    const pendingPayments = bookings.reduce((sum, booking) => {
  const isCancelled =
    booking.booking_status?.toLowerCase() === "cancelled";

  if (isCancelled) return sum;

  const bookingTransactions = transactions.filter(
    (transaction) => transaction.booking_id === booking.id
  );

  const hasTransactions = bookingTransactions.length > 0;

  const netPaid = hasTransactions
    ? bookingTransactions.reduce((total, transaction) => {
        if (
          transaction.transaction_type === "payment" ||
          transaction.transaction_type === "opening_balance"
        ) {
          return total + Number(transaction.amount || 0);
        }

        if (transaction.transaction_type === "refund") {
          return total - Number(transaction.amount || 0);
        }

        return total;
      }, 0)
    : Number(booking.customer_paid || 0);

  const outstanding = Math.max(
    0,
    Number(booking.booking_amount || 0) - Math.max(netPaid, 0)
  );

  return sum + outstanding;
}, 0);

    return {
      total: bookings.length,
      pending: bookings.filter((b) => b.booking_status === "Pending").length,
      confirmed: bookings.filter((b) => b.booking_status === "Booked").length,
      pendingPayments,
      flight: bookings.filter((b) => b.booking_type === "Flight").length,
      bus: bookings.filter((b) => b.booking_type === "Bus").length,
    };
  }, [bookings]);

  const openWhatsApp = (booking: Booking) => {
    let phone = booking.customer_phone.replace(/\D/g, "");

    if (phone.length === 10) phone = "91" + phone;

    const message =
      `Hello ${booking.customer_name},\n\n` +
      `Your ${booking.booking_type} booking with Keshri Travels:\n` +
      `${booking.origin} to ${booking.destination}\n` +
      `Travel date: ${booking.travel_date}\n` +
      `Booking status: ${booking.booking_status}\n` +
      (booking.booking_reference
        ? `Reference: ${booking.booking_reference}\n`
        : "") +
      `\nThank you for choosing Keshri Travels.`;

    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };



  return (
    <div className="min-h-screen bg-[#f5f6fa] text-slate-800">

      {/* Desktop Sidebar */}
 <AdminSidebar />

      {/* Main */}
      <main className="min-h-screen lg:ml-64">

        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4 sm:px-7 lg:px-9">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Keshri Travels / Workspace
              </p>
              <h1 className="mt-1 text-lg font-black tracking-tight text-[#101c35] sm:text-xl">
                Booking Management
              </h1>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={loadBookings}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:border-orange-300 hover:text-orange-600 sm:px-4"
              >
                ↻ <span className="hidden sm:inline">Refresh</span>
              </button>

              <div className="hidden h-9 w-px bg-slate-200 sm:block" />

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#101c35] text-xs font-black text-white">
                KT
              </div>
              
            </div>
          </div>

  
        </header>

        <div className="mx-auto max-w-[1600px] space-y-7 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">

          {/* Welcome banner */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#101c35] via-[#1a3155] to-[#294b72] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
            <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
            <div className="absolute -bottom-24 right-36 h-56 w-56 rounded-full bg-orange-500/10 blur-2xl" />

            <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-orange-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
                  Travel operations
                </div>
                <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                  Manage every journey.
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                  Keep flight and bus bookings, customer payments and
                  booking status organised in one place.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowForm((value) => !value);
                  setSuccess("");
                  setError("");
                }}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-950/30 transition hover:bg-orange-400"
              >
                <span className="text-lg">＋</span>
                Add new booking
              </button>
            </div>
          </section>

          {/* Alerts */}
          {error && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <span className="font-black">!</span>
              <p>{error}</p>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              <span className="font-black">✓</span>
              <p>{success}</p>
            </div>
          )}

          {/* Stats */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-[#101c35]">
                  Booking overview
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  A quick snapshot of your booking activity
                </p>
              </div>
              <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500 shadow-sm ring-1 ring-slate-200">
                ALL TIME
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[
                {
                  label: "Total bookings",
                  value: stats.total,
                  icon: "▤",
                  color: "bg-blue-50 text-blue-600",
                  note: "All recorded bookings",
                },
                {
                  label: "Pending bookings",
                  value: stats.pending,
                  icon: "◷",
                  color: "bg-amber-50 text-amber-600",
                  note: "Awaiting confirmation",
                },
                {
                  label: "Confirmed bookings",
                  value: stats.confirmed,
                  icon: "✓",
                  color: "bg-emerald-50 text-emerald-600",
                  note: "Successfully booked",
                },
                {
                  label: "Pending payment",
                  value: money(stats.pendingPayments),
                  icon: "₹",
                  color: "bg-orange-50 text-orange-600",
                  note: "Amount yet to collect",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-500">
                      {item.label}
                    </p>
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-base font-black ${item.color}`}>
                      {item.icon}
                    </span>
                  </div>
                  <p className="mt-4 text-2xl font-black tracking-tight text-[#101c35] sm:text-3xl">
                    {item.value}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {item.note}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Booking type summary */}
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Flight bookings
                </p>
                <p className="mt-2 text-2xl font-black text-[#101c35]">
                  {stats.flight}
                </p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-2xl">
                ✈️
              </span>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Bus bookings
                </p>
                <p className="mt-2 text-2xl font-black text-[#101c35]">
                  {stats.bus}
                </p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-2xl">
                🚌
              </span>
            </div>
          </section>

          {/* Add booking form */}
          {showForm && (
            <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-500">
                    New entry
                  </p>
                  <h2 className="mt-1 text-lg font-black text-[#101c35]">
                    Add new booking
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Enter the customer's travel and payment details.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50"
                >
                  Close ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-7 p-5 sm:p-7">
                <div>
                  <h3 className="mb-4 text-sm font-black text-[#101c35]">
                    01. Customer & journey details
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <div>
                      <label className={labelClass}>Booking type *</label>
                      <select
                        value={form.booking_type}
                        onChange={(e) => updateField("booking_type", e.target.value)}
                        className={inputClass}
                      >
                        <option value="Flight">Flight</option>
                        <option value="Bus">Bus</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Customer name *</label>
                      <input
                        required
                        value={form.customer_name}
                        onChange={(e) => updateField("customer_name", e.target.value)}
                        placeholder="Enter customer name"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Phone number *</label>
                      <input
                        required
                        type="tel"
                        value={form.customer_phone}
                        onChange={(e) => updateField("customer_phone", e.target.value)}
                        placeholder="Customer mobile number"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>From *</label>
                      <input
                        required
                        value={form.origin}
                        onChange={(e) => updateField("origin", e.target.value)}
                        placeholder="e.g. Patna"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>To *</label>
                      <input
                        required
                        value={form.destination}
                        onChange={(e) => updateField("destination", e.target.value)}
                        placeholder="e.g. Delhi"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Travel date *</label>
                      <input
                        required
                        type="date"
                        value={form.travel_date}
                        onChange={(e) => updateField("travel_date", e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Departure time</label>
                      <input
                        type="time"
                        value={form.departure_time}
                        onChange={(e) => updateField("departure_time", e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Passengers *</label>
                      <input
                        required
                        type="number"
                        min="1"
                        value={form.passenger_count}
                        onChange={(e) => updateField("passenger_count", e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Airline / Bus operator
                      </label>
                      <input
                        value={form.operator_name}
                        onChange={(e) => updateField("operator_name", e.target.value)}
                        placeholder="Operator name"
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2 xl:col-span-3">
                      <label className={labelClass}>
                        PNR / Ticket reference
                      </label>
                      <input
                        value={form.booking_reference}
                        onChange={(e) => updateField("booking_reference", e.target.value)}
                        placeholder="Enter PNR or ticket reference"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h3 className="mb-4 text-sm font-black text-[#101c35]">
                    02. Payment & commission
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ["Booking amount (₹)", "booking_amount"],
                      ["Customer paid (₹)", "customer_paid"],
                      ["Provider cost (₹)", "provider_cost"],
                      ["Commission earned (₹)", "commission_amount"],
                    ].map(([label, field]) => (
                      <div key={field}>
                        <label className={labelClass}>{label}</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={form[field as keyof typeof initialForm]}
                          onChange={(e) =>
                            updateField(field as keyof typeof initialForm, e.target.value)
                          }
                          placeholder="0.00"
                          className={inputClass}
                        />
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] text-slate-400">
                    Payment status is calculated from booking amount and customer payment.
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <label className={labelClass}>Additional notes</label>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    placeholder="Add any additional booking information..."
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setForm(initialForm);
                      setShowForm(false);
                    }}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving booking..." : "Save booking →"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Bookings list */}
          <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <h2 className="text-base font-black text-[#101c35]">
                    All bookings
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    View and manage your customer travel records
                  </p>
                </div>

                <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-slate-500">
                  {filteredBookings.length} RECORDS
                </span>
              </div>

              <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_180px_180px]">
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    ⌕
                  </span>
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search customer, phone, route or PNR..."
                    className={`${inputClass} pl-10`}
                  />
                </div>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className={inputClass}
                >
                  <option value="All">All booking types</option>
                  <option value="Flight">Flight</option>
                  <option value="Bus">Bus</option>
                </select>

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className={inputClass}
                >
                  <option value="All">All statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Booked">Booked</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-orange-500" />
                <p className="mt-3 text-xs font-medium text-slate-400">
                  Loading bookings...
                </p>
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                  ✈️
                </div>
                <h3 className="mt-4 text-sm font-black text-[#101c35]">
                  No bookings found
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Add a booking or adjust your search filters.
                </p>
                <button
                  onClick={() => {
                    setSearch("");
                    setFilter("All");
                    setTypeFilter("All");
                  }}
                  className="mt-4 text-xs font-bold text-orange-600 hover:text-orange-700"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="px-6 py-4">Customer</th>
                        <th className="px-5 py-4">Journey</th>
                        <th className="px-5 py-4">Travel date</th>
                        <th className="px-5 py-4">Amount / paid</th>
                        <th className="px-5 py-4">Payment</th>
                        <th className="px-5 py-4">Booking status</th>
                        <th className="px-5 py-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBookings.map((booking) => (
                        <tr key={booking.id} className="transition hover:bg-slate-50/70">
                          <td className="px-6 py-4">
                            <p className="text-sm font-bold text-[#101c35]">
                              {booking.customer_name}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {booking.customer_phone}
                            </p>
                            <span className="mt-2 inline-flex rounded-md bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-500">
                              {booking.booking_type}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-xs font-bold text-slate-700">
                              {booking.origin} → {booking.destination}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {booking.booking_reference || "Reference not added"}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-xs font-medium text-slate-600">
                            {booking.travel_date}
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-xs font-bold text-slate-800">
                              {money(booking.booking_amount)}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              Paid: {money(booking.customer_paid)}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyle(booking.payment_status)}`}>
                              {booking.payment_status}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <select
                              value={booking.booking_status}
                              onChange={(e) => updateStatus(booking.id, e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-orange-400"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Booked">Booked</option>
                              <option value="Cancelled">Cancelled</option>
                              <option value="Completed">Completed</option>
                            </select>
                          </td>

                          <td className="px-5 py-4">
                            <button
                              onClick={() => openWhatsApp(booking)}
                              className="rounded-lg bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-100"
                            >
                              WhatsApp ↗
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile and tablet cards */}
                <div className="space-y-3 p-4 lg:hidden">
                  {filteredBookings.map((booking) => (
                    <article
                      key={booking.id}
                      className="rounded-2xl border border-slate-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-black text-[#101c35]">
                            {booking.customer_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {booking.customer_phone}
                          </p>
                        </div>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-bold text-slate-600">
                          {booking.booking_type === "Flight" ? "✈ Flight" : "🚌 Bus"}
                        </span>
                      </div>

                      <div className="my-4 rounded-xl bg-slate-50 p-3">
                        <p className="text-sm font-bold text-slate-800">
                          {booking.origin} → {booking.destination}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Travel date: {booking.travel_date}
                        </p>
                        {booking.booking_reference && (
                          <p className="mt-1 text-xs text-slate-400">
                            Reference: {booking.booking_reference}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] font-semibold text-slate-400">
                            Booking amount
                          </p>
                          <p className="mt-1 text-sm font-black text-slate-800">
                            {money(booking.booking_amount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-slate-400">
                            Customer paid
                          </p>
                          <p className="mt-1 text-sm font-black text-slate-800">
                            {money(booking.customer_paid)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <div className="flex flex-wrap gap-2">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyle(booking.booking_status)}`}>
                            {booking.booking_status}
                          </span>
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyle(booking.payment_status)}`}>
                            {booking.payment_status}
                          </span>
                        </div>

                        <button
                          onClick={() => openWhatsApp(booking)}
                          className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"
                        >
                          WhatsApp ↗
                        </button>
                      </div>

                      <div className="mt-3">
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Update booking status
                        </label>
                        <select
                          value={booking.booking_status}
                          onChange={(e) => updateStatus(booking.id, e.target.value)}
                          className={inputClass}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Booked">Booked</option>
                          <option value="Cancelled">Cancelled</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          <footer className="flex flex-col items-center justify-between gap-2 pb-4 text-[10px] text-slate-400 sm:flex-row">
            <p>© 2026 Keshri Travels. All rights reserved.</p>
            <p>Travel operations workspace</p>
          </footer>
        </div>
      </main>
    </div>
  );
}


"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
  booking_amount: number;
  customer_paid: number;
  payment_status: "Pending" | "Partial" | "Paid" | "Refunded";
  booking_status: string;
};

type PaymentTransaction = {
  id: string;
  booking_id: string;
  transaction_type: "payment" | "refund" | "opening_balance";
  amount: number;
  payment_method: string;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function PaymentsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [bookingId, setBookingId] = useState("");
  const [transactionType, setTransactionType] =
    useState<"payment" | "refund">("payment");

  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  // Outstanding balance helper
  const getOutstandingBalance = (booking: Booking) => {
    if (booking.payment_status === "Refunded") {
      return 0;
    }

    return Math.max(
      Number(booking.booking_amount || 0) -
        Number(booking.customer_paid || 0),
      0
    );
  };

  // Load bookings and transactions
  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [bookingResult, transactionResult] = await Promise.all([
      supabase
        .from("bookings")
        .select(
          "id, customer_name, customer_phone, booking_type, origin, destination, travel_date, booking_amount, customer_paid, payment_status, booking_status"
        )
        .order("created_at", { ascending: false }),

      supabase
        .from("payment_transactions")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (bookingResult.error) {
      setError(bookingResult.error.message);
      setLoading(false);
      return;
    }

    if (transactionResult.error) {
      setError(transactionResult.error.message);
      setLoading(false);
      return;
    }

    const bookingData = (bookingResult.data || []) as Booking[];

    setBookings(bookingData);

    setTransactions(
      (transactionResult.data || []) as PaymentTransaction[]
    );

    setBookingId((current) => {
      if (current && bookingData.some((b) => b.id === current)) {
        return current;
      }

      return bookingData[0]?.id || "";
    });

    setLoading(false);
  }, []);

  // Authentication
  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      const { data, error: authError } = await supabase.auth.getUser();

      if (!mounted) return;

      if (authError || !data.user) {
        router.replace("/admin/login");
        return;
      }

      await loadData();
    };

    checkAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace("/admin/login");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router, loadData]);

  const selectedBooking = bookings.find(
    (booking) => booking.id === bookingId
  );

  const selectedBalance = selectedBooking
    ? getOutstandingBalance(selectedBooking)
    : 0;

  const maximumTransactionAmount =
    transactionType === "refund"
      ? Number(selectedBooking?.customer_paid || 0)
      : selectedBalance;

  // Booking search and filters
  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const text =
        `${booking.customer_name} ${booking.customer_phone} ${booking.origin} ${booking.destination}`.toLowerCase();

      const matchesSearch = text.includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" ||
        booking.payment_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [bookings, search, statusFilter]);

  // Financial calculations
  const totalCollection = bookings.reduce(
    (sum, booking) =>
      sum + Number(booking.customer_paid || 0),
    0
  );

  // const totalBookingAmount = bookings.reduce(
  //   (sum, booking) =>
  //     sum + Number(booking.booking_amount || 0),
  //   0
  // );

  const totalBookingAmount = bookings.reduce((sum, booking) => {
  const isCancelled =
    booking.booking_status?.toLowerCase() === "cancelled";

  const isRefunded =
    booking.payment_status?.toLowerCase() === "refunded";

  if (isCancelled || isRefunded) return sum;

  return sum + Number(booking.booking_amount || 0);
}, 0);

  const totalOutstanding = bookings.reduce(
    (sum, booking) =>
      sum + getOutstandingBalance(booking),
    0
  );

  const pendingCount = bookings.filter(
    (booking) =>
      booking.payment_status === "Pending" ||
      booking.payment_status === "Partial"
  ).length;

  // Open payment form
  const openPaymentForm = (id?: string) => {
    if (id) {
      setBookingId(id);
    }

    setTransactionType("payment");
    setAmount("");
    setReferenceNumber("");
    setNotes("");
    setError("");
    setSuccess("");
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Open refund form
  const openRefundForm = (id: string) => {
    setBookingId(id);
    setTransactionType("refund");
    setAmount("");
    setReferenceNumber("");
    setNotes("");
    setError("");
    setSuccess("");
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Submit payment or refund
  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!bookingId || !selectedBooking) {
      setError("Please select a booking.");
      return;
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid amount greater than zero.");
      return;
    }

    if (transactionType === "payment") {
      const currentBalance = getOutstandingBalance(selectedBooking);

      if (numericAmount > currentBalance) {
        setError(
          `Amount cannot exceed remaining balance ${money(currentBalance)}.`
        );
        return;
      }
    }

    if (transactionType === "refund") {
      const currentPaid = Number(selectedBooking.customer_paid || 0);

      if (numericAmount > currentPaid) {
        setError(
          `Refund cannot exceed amount already paid ${money(currentPaid)}.`
        );
        return;
      }

      if (selectedBooking.payment_status === "Refunded") {
        setError("This booking has already been fully refunded.");
        return;
      }
    }

    setSaving(true);

    const { error: insertError } = await supabase
      .from("payment_transactions")
      .insert({
        booking_id: bookingId,
        transaction_type: transactionType,
        amount: numericAmount,
        payment_method: paymentMethod,
        reference_number: referenceNumber.trim() || null,
        notes: notes.trim() || null,
      });

    if (insertError) {
      setSaving(false);
      setError(insertError.message);
      return;
    }

    setSuccess(
      transactionType === "payment"
        ? "Payment recorded successfully."
        : "Refund recorded successfully."
    );

    setAmount("");
    setReferenceNumber("");
    setNotes("");
    setTransactionType("payment");
    setShowForm(false);

    await loadData();

    setSaving(false);
  };

  // WhatsApp reminder
  const sendWhatsAppReminder = (booking: Booking) => {
    const balance = getOutstandingBalance(booking);

    if (balance <= 0) return;

    const message = `Hello ${booking.customer_name}, this is Keshri Travels. Your ${booking.booking_type} booking from ${booking.origin} to ${booking.destination} has a pending payment of ${money(balance)}. Please contact us for payment. Thank you.`;

    const phone = booking.customer_phone.replace(/\D/g, "");

    const whatsappPhone =
      phone.length === 10 ? `91${phone}` : phone;

    window.open(
      `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const bookingMap = new Map(
    bookings.map((booking) => [booking.id, booking])
  );

  // Status styles
  const statusClass = (status: string) => {
    if (status === "Paid") {
      return "bg-emerald-50 text-emerald-700";
    }

    if (status === "Partial") {
      return "bg-amber-50 text-amber-700";
    }

    if (status === "Refunded") {
      return "bg-purple-50 text-purple-700";
    }

    return "bg-rose-50 text-rose-700";
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <AdminSidebar />

      <main className="min-h-screen lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur md:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-500">
              Keshri Travels / Finance
            </p>

            <h1 className="text-xl font-black text-slate-900 md:text-2xl">
              Payment Management
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/dashboard"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold hover:bg-slate-50"
            >
              Dashboard
            </Link>

            <Link
              href="/admin/bookings"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold hover:bg-slate-50"
            >
              Bookings
            </Link>

            <button
              onClick={() => openPaymentForm()}
              className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-500/20 hover:bg-orange-600"
            >
              + Add transaction
            </button>
          </div>
        </header>

        <div className="space-y-6 p-4 md:p-8">
          {/* Alerts */}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
              {success}
            </div>
          )}

          {/* Overview */}
          <section className="rounded-3xl bg-gradient-to-r from-[#101c35] to-[#263b61] p-6 text-white shadow-xl md:p-8">
            <p className="text-sm font-semibold text-orange-300">
              FINANCIAL OVERVIEW
            </p>

            <h2 className="mt-2 text-2xl font-black md:text-3xl">
              Track every rupee.
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              Record customer payments, manage refunds and keep track of
              outstanding booking balances in one place.
            </p>
          </section>

          {/* Financial cards */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total booking value",
                value: money(totalBookingAmount),
                detail: `${bookings.length} bookings`,
              },
              {
                label: "Net collection",
                value: money(totalCollection),
                detail: "Customer amount received after refunds",
              },
              {
                label: "Outstanding balance",
                value: money(totalOutstanding),
                detail: `${pendingCount} pending / partial`,
              },
              {
                label: "Transactions",
                value: transactions.length.toString(),
                detail: "Payments and refunds",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-medium text-slate-500">
                  {item.label}
                </p>

                <p className="mt-3 break-words text-2xl font-black text-slate-900">
                  {item.value}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {item.detail}
                </p>
              </div>
            ))}
          </section>

          {/* Transaction form */}
          {showForm && (
            <section
              id="payment-form"
              className="rounded-3xl border border-orange-200 bg-white p-5 shadow-sm md:p-7"
            >
              <div className="mb-6 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-orange-500">
                    New transaction
                  </p>

                  <h2 className="mt-1 text-xl font-black text-slate-900">
                    {transactionType === "refund"
                      ? "Record refund"
                      : "Record payment"}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100"
                >
                  Close ✕
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  {/* Booking */}
                  <label className="space-y-2 text-sm font-bold text-slate-700">
                    <span>Select booking *</span>

                    <select
                      required
                      value={bookingId}
                      onChange={(e) => setBookingId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-orange-400"
                    >
                      <option value="">Choose a booking</option>

                      {bookings.map((booking) => (
                        <option key={booking.id} value={booking.id}>
                          {booking.customer_name} — {booking.booking_type} —{" "}
                          {booking.origin} to {booking.destination}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Transaction type */}
                  <label className="space-y-2 text-sm font-bold text-slate-700">
                    <span>Transaction type *</span>

                    <select
                      value={transactionType}
                      onChange={(e) => {
                        setTransactionType(
                          e.target.value as "payment" | "refund"
                        );
                        setAmount("");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-orange-400"
                    >
                      <option value="payment">Payment received</option>
                      <option value="refund">Refund issued</option>
                    </select>
                  </label>

                  {/* Amount */}
                  <label className="space-y-2 text-sm font-bold text-slate-700">
                    <span>Amount (₹) *</span>

                    <input
                      type="number"
                      min="0.01"
                      max={maximumTransactionAmount}
                      step="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Enter amount"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400"
                    />

                    <span className="block text-xs font-medium text-slate-400">
                      Maximum: {money(maximumTransactionAmount)}
                    </span>
                  </label>

                  {/* Payment method */}
                  <label className="space-y-2 text-sm font-bold text-slate-700">
                    <span>
                      {transactionType === "refund"
                        ? "Refund method *"
                        : "Payment method *"}
                    </span>

                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-orange-400"
                    >
                      <option value="upi">UPI</option>
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank transfer</option>
                      <option value="card">Card</option>
                      <option value="other">Other</option>
                    </select>
                  </label>

                  {/* Reference */}
                  <label className="space-y-2 text-sm font-bold text-slate-700 md:col-span-2">
                    <span>Reference / UTR number</span>

                    <input
                      value={referenceNumber}
                      onChange={(e) =>
                        setReferenceNumber(e.target.value)
                      }
                      placeholder="Optional transaction reference"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400"
                    />
                  </label>

                  {/* Notes */}
                  <label className="space-y-2 text-sm font-bold text-slate-700 md:col-span-2">
                    <span>Notes</span>

                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        transactionType === "refund"
                          ? "Reason for refund..."
                          : "Add payment details or remarks..."
                      }
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400"
                    />
                  </label>
                </div>

                {/* Booking summary */}
                {selectedBooking && (
                  <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        Booking amount
                      </p>

                      <p className="mt-1 font-black">
                        {money(Number(selectedBooking.booking_amount))}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Net amount paid
                      </p>

                      <p className="mt-1 font-black text-emerald-700">
                        {money(Number(selectedBooking.customer_paid))}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        {transactionType === "refund"
                          ? "Maximum refundable"
                          : "Remaining balance"}
                      </p>

                      <p className="mt-1 font-black text-orange-600">
                        {money(maximumTransactionAmount)}
                      </p>
                    </div>
                  </div>
                )}

                {/* Form actions */}
                <div className="flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      saving ||
                      !bookings.length ||
                      maximumTransactionAmount <= 0
                    }
                    className={`rounded-xl px-6 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                      transactionType === "refund"
                        ? "bg-purple-600 hover:bg-purple-700"
                        : "bg-orange-500 hover:bg-orange-600"
                    }`}
                  >
                    {saving
                      ? "Saving..."
                      : transactionType === "refund"
                        ? "Save refund"
                        : "Save payment"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Booking payment status */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Booking payment status
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Search bookings and see how much each customer owes.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search customer or route..."
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-400"
                >
                  <option value="All">All statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Partial">Partial</option>
                  <option value="Paid">Paid</option>
                  <option value="Refunded">Refunded</option>
                </select>
              </div>
            </div>

            {loading ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Loading payment records...
              </p>
            ) : filteredBookings.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                No matching bookings found.
              </p>
            ) : (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="px-3 py-3">Customer / Route</th>
                      <th className="px-3 py-3">Booking value</th>
                      <th className="px-3 py-3">Paid</th>
                      <th className="px-3 py-3">Balance</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredBookings.map((booking) => {
                      const balance = getOutstandingBalance(booking);

                      const paid = Number(booking.customer_paid || 0);

                      return (
                        <tr
                          key={booking.id}
                          className="border-b border-slate-50 last:border-0"
                        >
                          <td className="px-3 py-4">
                            <p className="font-bold text-slate-900">
                              {booking.customer_name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {booking.booking_type} · {booking.origin} →{" "}
                              {booking.destination}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {booking.customer_phone}
                            </p>
                          </td>

                          <td className="px-3 py-4 font-semibold">
                            {money(Number(booking.booking_amount))}
                          </td>

                          <td className="px-3 py-4 font-semibold text-emerald-700">
                            {money(paid)}
                          </td>

                          <td className="px-3 py-4 font-bold text-orange-600">
                            {money(balance)}
                          </td>

                          <td className="px-3 py-4">
                            <span
                              className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusClass(
                                booking.payment_status
                              )}`}
                            >
                              {booking.payment_status}
                            </span>
                          </td>

                          <td className="px-3 py-4">
                            <div className="flex flex-wrap gap-2">
                              {balance > 0 &&
                                booking.payment_status !== "Refunded" && (
                                  <button
                                    onClick={() =>
                                      openPaymentForm(booking.id)
                                    }
                                    className="rounded-lg bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100"
                                  >
                                    Add payment
                                  </button>
                                )}

                              {paid > 0 &&
                                booking.payment_status !== "Refunded" && (
                                  <button
                                    onClick={() =>
                                      openRefundForm(booking.id)
                                    }
                                    className="rounded-lg bg-purple-50 px-3 py-2 text-xs font-bold text-purple-700 hover:bg-purple-100"
                                  >
                                    Refund
                                  </button>
                                )}

                              {balance > 0 &&
                                booking.payment_status !== "Refunded" && (
                                  <button
                                    onClick={() =>
                                      sendWhatsAppReminder(booking)
                                    }
                                    className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                                  >
                                    WhatsApp
                                  </button>
                                )}

                              {booking.payment_status === "Refunded" && (
                                <span className="rounded-lg bg-purple-50 px-3 py-2 text-xs font-bold text-purple-700">
                                  Fully refunded
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Transaction history */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
            <div>
              <h2 className="text-lg font-black text-slate-900">
                Transaction history
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Every recorded payment and refund appears here.
              </p>
            </div>

            {loading ? (
              <p className="py-8 text-sm text-slate-500">
                Loading...
              </p>
            ) : transactions.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No transactions recorded yet.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {transactions.map((transaction) => {
                  const booking = bookingMap.get(transaction.booking_id);

                  const isRefund =
                    transaction.transaction_type === "refund";

                  const isOpening =
                    transaction.transaction_type === "opening_balance";

                  return (
                    <div
                      key={transaction.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-slate-900">
                            {booking?.customer_name || "Booking"}
                          </p>

                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              isRefund
                                ? "bg-purple-50 text-purple-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {isRefund
                              ? "Refund"
                              : isOpening
                                ? "Opening balance"
                                : "Payment"}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          {booking
                            ? `${booking.booking_type} · ${booking.origin} → ${booking.destination}`
                            : "Booking details unavailable"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {dateTime(transaction.created_at)} ·{" "}
                          {transaction.payment_method.replace("_", " ")}
                        </p>

                        {transaction.reference_number && (
                          <p className="mt-1 text-xs text-slate-500">
                            Ref: {transaction.reference_number}
                          </p>
                        )}

                        {transaction.notes && (
                          <p className="mt-1 text-xs text-slate-500">
                            {transaction.notes}
                          </p>
                        )}
                      </div>

                      <p
                        className={`text-lg font-black ${
                          isRefund
                            ? "text-purple-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {isRefund ? "− " : "+ "}
                        {money(Number(transaction.amount))}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <p className="pb-4 text-center text-xs text-slate-400">
            Keshri Travels ·
          </p>
        </div>
      </main>
    </div>
  );
}

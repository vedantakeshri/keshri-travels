
"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import AdminSidebar from "@/app/components/admin/AdminSidebar";
import AdminHeader from "@/app/components/admin/AdminHeader";

type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type Booking = {
  id: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  booking_type: "Flight" | "Bus";
  origin: string;
  destination: string;
  travel_date: string;
  booking_status: string;
  payment_status: string;
  booking_amount: number;
  customer_paid: number;
  provider_cost: number;
  commission_amount: number;
  booking_reference: string | null;
  operator_name: string | null;
  created_at: string;
};

type Enquiry = {
  id: string;
  name: string;
  phone: string;
  service: string;
  message: string | null;
  status: string;
  follow_up_at: string | null;
  created_at: string;
};

type Transaction = {
  id: string;
  booking_id: string;
  transaction_type: "payment" | "refund" | "opening_balance";
  amount: number;
  payment_method: string;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
};

/* -------------------- Helpers -------------------- */

const money = (amount: number | null | undefined) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date: string | null | undefined) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

const formatDateTime = (date: string | null | undefined) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
};

const whatsappLink = (phone: string) => {
  const number = phone.replace(/\D/g, "");
  const finalNumber = number.length === 10 ? `91${number}` : number;

  return `https://wa.me/${finalNumber}`;
};

/* -------------------- Main Page -------------------- */

function CustomerProfileContent() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const customerId = params.id;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* -------------------- Load Data -------------------- */

  const loadCustomerData = useCallback(async () => {
    if (!customerId) return;

    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/admin/login");
        return;
      }

      const { data: customerData, error: customerError } = await supabase
        .from("customers")
        .select("*")
        .eq("id", customerId)
        .single();

      if (customerError) throw customerError;

      setCustomer(customerData as Customer);

      const { data: bookingData, error: bookingError } = await supabase
        .from("bookings")
        .select("*")
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false });

      if (bookingError) throw bookingError;

      const bookingList = (bookingData || []) as Booking[];

      setBookings(bookingList);

      const { data: enquiryData, error: enquiryError } = await supabase
        .from("enquiries")
        .select("*")
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false });

      if (enquiryError) throw enquiryError;

      setEnquiries((enquiryData || []) as Enquiry[]);

      if (bookingList.length > 0) {
        const bookingIds = bookingList.map((booking) => booking.id);

        const { data: transactionData, error: transactionError } =
          await supabase
            .from("payment_transactions")
            .select("*")
            .in("booking_id", bookingIds)
            .order("created_at", { ascending: false });

        if (transactionError) throw transactionError;

        setTransactions((transactionData || []) as Transaction[]);
      } else {
        setTransactions([]);
      }
    } catch (err: unknown) {
      console.error("Customer profile error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load customer details."
      );
    } finally {
      setLoading(false);
    }
  }, [customerId, router]);

  useEffect(() => {
    loadCustomerData();
  }, [loadCustomerData]);

  /* -------------------- Financial Calculations -------------------- */

  const financials = useMemo(() => {
    const totalPayments = transactions
      .filter(
        (transaction) =>
          transaction.transaction_type === "payment" ||
          transaction.transaction_type === "opening_balance"
      )
      .reduce(
        (sum, transaction) => sum + Number(transaction.amount || 0),
        0
      );

    const totalRefunds = transactions
      .filter((transaction) => transaction.transaction_type === "refund")
      .reduce(
        (sum, transaction) => sum + Number(transaction.amount || 0),
        0
      );

    const totalCollected = Math.max(0, totalPayments - totalRefunds);

    const totalBookingAmount = bookings.reduce(
      (sum, booking) => sum + Number(booking.booking_amount || 0),
      0
    );

    const outstanding = Math.max(0, totalBookingAmount - totalCollected);

    const totalCommission = bookings.reduce((sum, booking) => {
      const bookingTransactions = transactions.filter(
        (transaction) => transaction.booking_id === booking.id
      );

      const payments = bookingTransactions
        .filter(
          (transaction) =>
            transaction.transaction_type === "payment" ||
            transaction.transaction_type === "opening_balance"
        )
        .reduce(
          (total, transaction) => total + Number(transaction.amount || 0),
          0
        );

      const refunds = bookingTransactions
        .filter((transaction) => transaction.transaction_type === "refund")
        .reduce(
          (total, transaction) => total + Number(transaction.amount || 0),
          0
        );

      const isFullyRefunded =
        refunds > 0 &&
        refunds >= payments &&
        booking.booking_status.toLowerCase() === "cancelled";

      return (
        sum + (isFullyRefunded ? 0 : Number(booking.commission_amount || 0))
      );
    }, 0);

    return {
      totalPayments,
      totalRefunds,
      totalCollected,
      totalBookingAmount,
      outstanding,
      totalCommission,
    };
  }, [bookings, transactions]);

  const initials =
    customer?.name
      ?.trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CU";

  /* -------------------- Loading -------------------- */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fc]">
        <div className="rounded-3xl border border-slate-200 bg-white px-10 py-9 text-center shadow-xl shadow-slate-200/50">
          <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-[3px] border-indigo-100 border-t-indigo-600" />

          <p className="text-sm font-bold text-slate-800">
            Loading customer profile
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Preparing your customer information...
          </p>
        </div>
      </div>
    );
  }

  /* -------------------- Error -------------------- */

  if (error || !customer) {
    return (
      <div className="min-h-screen bg-[#f4f6fc]">
        <AdminSidebar />

        <main className="min-h-screen px-4 pb-10 pt-24 sm:px-7 lg:ml-[270px] lg:px-10">
          <div className="mx-auto max-w-2xl rounded-3xl border border-rose-100 bg-white p-10 text-center shadow-xl shadow-slate-200/40">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-2xl">
              ⚠️
            </div>

            <h2 className="mt-5 text-xl font-extrabold text-slate-900">
              Unable to load customer
            </h2>

            <p className="mt-2 text-sm text-rose-600">{error || "Customer not found."}</p>

            <button
              onClick={() => router.push("/admin/customers")}
              className="mt-7 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              ← Back to Customers
            </button>
          </div>
        </main>
      </div>
    );
  }

  /* -------------------- Main UI -------------------- */

  return (
    <div className="min-h-screen bg-[#f4f6fc] text-slate-800">
      <AdminSidebar />

      <main className="min-h-screen px-4 pb-10 pt-20 sm:px-6 lg:ml-[270px] lg:px-9 lg:pt-8">
        <div className="mx-auto max-w-[1500px] space-y-7">

          {/* Top Navigation */}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => router.push("/admin/customers")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-indigo-200 hover:text-indigo-700"
            >
              <span>←</span>
              Back to Customers
            </button>

            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              PRIVATE CUSTOMER RECORD
            </div>
          </div>

          {/* Admin Header */}

          <AdminHeader
            title="Customer Profile"
            onRefresh={loadCustomerData}
            refreshing={loading}
          />

          {/* Customer Hero */}

          <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#101936] via-[#1c2c59] to-[#414db0] p-6 text-white shadow-2xl shadow-indigo-950/15 sm:p-9">

            <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border-[45px] border-white/[0.04]" />

            <div className="pointer-events-none absolute -bottom-40 right-40 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />

            <div className="relative flex flex-col gap-7 xl:flex-row xl:items-center xl:justify-between">

              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[25px] border border-white/20 bg-white/10 text-2xl font-extrabold shadow-inner backdrop-blur">
                  {initials}
                </div>

                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-200">
                      Customer Account
                    </span>

                    <span className="text-xs text-indigo-200">
                      ID · {customer.id.slice(0, 8).toUpperCase()}
                    </span>
                  </div>

                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {customer.name}
                  </h1>

                  <p className="mt-2 flex items-center gap-2 text-sm text-indigo-100">
                    <span>📅</span>
                    Customer since {formatDate(customer.created_at)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={`tel:${customer.phone}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                >
                  ☎ Call Customer
                </a>

                <a
                  href={whatsappLink(customer.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#20c879] px-5 py-3 text-sm font-extrabold text-[#063b27] shadow-lg shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:bg-[#48df99]"
                >
                  WhatsApp ↗
                </a>
              </div>
            </div>

            {/* Customer Contact Information */}

            <div className="relative mt-8 grid gap-5 border-t border-white/10 pt-7 sm:grid-cols-2 xl:grid-cols-3">

              <ContactDetail
                icon="☎"
                label="Phone Number"
                value={customer.phone}
              />

              <ContactDetail
                icon="✉"
                label="Email Address"
                value={customer.email || "Not provided"}
              />

              <ContactDetail
                icon="⌖"
                label="Address"
                value={customer.address || "Not provided"}
              />

            </div>
          </section>

          {/* Customer Notes */}

          {customer.notes && (
            <section className="rounded-2xl border border-amber-100 bg-gradient-to-r from-amber-50 to-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="text-lg">📝</span>

                <p className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-amber-700">
                  Customer Notes
                </p>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-amber-950">
                {customer.notes}
              </p>
            </section>
          )}

          {/* Statistics */}

          <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">

            <Stat
              title="Total Bookings"
              value={bookings.length.toString()}
              detail="All linked reservations"
              icon="✈"
              color="blue"
            />

            <Stat
              title="Total Enquiries"
              value={enquiries.length.toString()}
              detail="Customer service requests"
              icon="✉"
              color="purple"
            />

            <Stat
              title="Amount Collected"
              value={money(financials.totalCollected)}
              detail="Net of recorded refunds"
              icon="₹"
              color="green"
            />

            <Stat
              title="Outstanding"
              value={money(financials.outstanding)}
              detail="Remaining booking balance"
              icon="◷"
              color="orange"
            />

          </section>

          {/* Financial Overview */}

          <section className="overflow-hidden rounded-[26px] border border-slate-200/70 bg-white shadow-sm shadow-slate-200/40">

            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">

              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                  Financial Overview
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Complete financial summary for this customer
                </p>
              </div>

              <span className="w-fit rounded-full bg-indigo-50 px-4 py-2 text-[11px] font-extrabold text-indigo-700">
                ₹ INR SUMMARY
              </span>
            </div>

            <div className="grid gap-px bg-slate-100 sm:grid-cols-2 xl:grid-cols-4">

              <FinancialItem
                label="Total Booking Amount"
                value={money(financials.totalBookingAmount)}
              />

              <FinancialItem
                label="Total Payments"
                value={money(financials.totalPayments)}
              />

              <FinancialItem
                label="Total Refunds"
                value={money(financials.totalRefunds)}
                negative
              />

              <FinancialItem
                label="Commission Recorded"
                value={money(financials.totalCommission)}
              />

            </div>

            {transactions.length === 0 && bookings.length > 0 && (
              <div className="m-5 rounded-xl border border-amber-100 bg-amber-50 p-4 text-xs leading-5 text-amber-800">
                ⚠ No payment transactions are recorded for these bookings yet.
                The collected amount above may therefore not reflect payments
                entered only in the booking record.
              </div>
            )}
          </section>

          {/* Booking History */}

          <section className="overflow-hidden rounded-[26px] border border-slate-200/70 bg-white shadow-sm shadow-slate-200/40">

            <SectionHeader
              title="Booking History"
              subtitle="Travel reservations linked to this customer"
              count={bookings.length}
              icon="✈"
            />

            {bookings.length === 0 ? (
              <Empty message="No bookings linked to this customer yet." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">

                  <thead className="bg-slate-50/80 text-[10px] uppercase tracking-[0.14em] text-slate-400">
                    <tr>
                      <th className="px-6 py-4 font-extrabold">Booking</th>
                      <th className="px-6 py-4 font-extrabold">Route</th>
                      <th className="px-6 py-4 font-extrabold">Travel Date</th>
                      <th className="px-6 py-4 font-extrabold">Amount</th>
                      <th className="px-6 py-4 font-extrabold">Booking Status</th>
                      <th className="px-6 py-4 font-extrabold">Payment</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {bookings.map((booking) => (
                      <tr
                        key={booking.id}
                        className="transition hover:bg-indigo-50/30"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">

                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-lg text-indigo-700">
                              {booking.booking_type === "Flight" ? "✈" : "🚌"}
                            </div>

                            <div>
                              <p className="font-bold text-slate-800">
                                {booking.booking_type} Booking
                              </p>

                              <p className="mt-1 text-[11px] text-slate-400">
                                Ref: {booking.booking_reference || booking.id.slice(0, 8)}
                              </p>
                            </div>

                          </div>
                        </td>

                        <td className="px-6 py-5">
                          <p className="font-bold text-slate-700">
                            {booking.origin}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            → {booking.destination}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-6 py-5 text-slate-600">
                          {formatDate(booking.travel_date)}
                        </td>

                        <td className="whitespace-nowrap px-6 py-5 font-extrabold text-slate-900">
                          {money(booking.booking_amount)}
                        </td>

                        <td className="px-6 py-5">
                          <Status value={booking.booking_status} />
                        </td>

                        <td className="px-6 py-5">
                          <Status value={booking.payment_status} />
                        </td>
                      </tr>
                    ))}

                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Enquiry History */}

          <section className="overflow-hidden rounded-[26px] border border-slate-200/70 bg-white shadow-sm shadow-slate-200/40">

            <SectionHeader
              title="Enquiry History"
              subtitle="Customer questions and service requests"
              count={enquiries.length}
              icon="✉"
            />

            {enquiries.length === 0 ? (
              <Empty message="No enquiries linked to this customer yet." />
            ) : (
              <div className="divide-y divide-slate-100">

                {enquiries.map((enquiry) => (
                  <div
                    key={enquiry.id}
                    className="flex flex-col justify-between gap-4 px-6 py-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
                  >
                    <div className="flex gap-3">

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-lg text-violet-700">
                        ✉
                      </div>

                      <div className="min-w-0">

                        <p className="font-extrabold text-slate-800">
                          {enquiry.service}
                        </p>

                        {enquiry.message && (
                          <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-500">
                            {enquiry.message}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-slate-400">

                          <span>
                            📅 Created: {formatDateTime(enquiry.created_at)}
                          </span>

                          {enquiry.follow_up_at && (
                            <span>
                              ◷ Follow-up: {formatDateTime(enquiry.follow_up_at)}
                            </span>
                          )}

                        </div>
                      </div>
                    </div>

                    <div className="sm:shrink-0">
                      <Status value={enquiry.status} />
                    </div>
                  </div>
                ))}

              </div>
            )}
          </section>

          {/* Payment History */}

          <section className="overflow-hidden rounded-[26px] border border-slate-200/70 bg-white shadow-sm shadow-slate-200/40">

            <SectionHeader
              title="Payment & Refund History"
              subtitle="All recorded financial transactions"
              count={transactions.length}
              icon="₹"
            />

            {transactions.length === 0 ? (
              <Empty message="No payment or refund transactions found." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">

                  <thead className="bg-slate-50/80 text-[10px] uppercase tracking-[0.14em] text-slate-400">
                    <tr>
                      <th className="px-6 py-4 font-extrabold">Date</th>
                      <th className="px-6 py-4 font-extrabold">Type</th>
                      <th className="px-6 py-4 font-extrabold">Method</th>
                      <th className="px-6 py-4 font-extrabold">Reference</th>
                      <th className="px-6 py-4 font-extrabold">Amount</th>
                      <th className="px-6 py-4 font-extrabold">Notes</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {transactions.map((transaction) => {
                      const isRefund =
                        transaction.transaction_type === "refund";

                      return (
                        <tr
                          key={transaction.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="whitespace-nowrap px-6 py-5 text-slate-500">
                            {formatDateTime(transaction.created_at)}
                          </td>

                          <td className="px-6 py-5">
                            <Status value={transaction.transaction_type} />
                          </td>

                          <td className="px-6 py-5 capitalize text-slate-600">
                            {transaction.payment_method.replace(/_/g, " ")}
                          </td>

                          <td className="px-6 py-5 text-slate-500">
                            {transaction.reference_number || "—"}
                          </td>

                          <td
                            className={`whitespace-nowrap px-6 py-5 font-extrabold ${
                              isRefund ? "text-rose-600" : "text-emerald-600"
                            }`}
                          >
                            {isRefund ? "−" : "+"}
                            {money(transaction.amount)}
                          </td>

                          <td className="max-w-[220px] truncate px-6 py-5 text-slate-500">
                            {transaction.notes || "—"}
                          </td>
                        </tr>
                      );
                    })}

                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Footer */}

          <div className="flex flex-col justify-between gap-3 border-t border-slate-200 pt-5 text-[11px] text-slate-400 sm:flex-row">

            <span>
              Customer Profile · Last updated {formatDate(customer.updated_at)}
            </span>

            <span className="font-semibold">
              Keshri Travels · Admin Workspace
            </span>

          </div>

        </div>
      </main>
    </div>
  );
}

/* -------------------- Reusable Components -------------------- */

function ContactDetail({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-base text-indigo-100">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-indigo-200/70">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-white">
          {value}
        </p>
      </div>
    </div>
  );
}

/* -------------------- Stat Cards -------------------- */

function Stat({
  title,
  value,
  detail,
  icon,
  color,
}: {
  title: string;
  value: string;
  detail: string;
  icon: string;
  color: "blue" | "purple" | "green" | "orange";
}) {
  const styles = {
    blue: {
      icon: "bg-indigo-50 text-indigo-700 ring-indigo-100",
      accent: "bg-indigo-500",
    },
    purple: {
      icon: "bg-violet-50 text-violet-700 ring-violet-100",
      accent: "bg-violet-500",
    },
    green: {
      icon: "bg-emerald-50 text-emerald-700 ring-emerald-100",
      accent: "bg-emerald-500",
    },
    orange: {
      icon: "bg-amber-50 text-amber-700 ring-amber-100",
      accent: "bg-amber-500",
    },
  };

  return (
    <div className="group relative overflow-hidden rounded-[24px] border border-slate-200/70 bg-white p-5 shadow-sm shadow-slate-200/30 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60">

      <div className={`absolute left-0 top-0 h-1 w-full ${styles[color].accent}`} />

      <div className="flex items-center justify-between gap-3">

        <p className="text-sm font-bold text-slate-500">{title}</p>

        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl ring-1 ${styles[color].icon}`}>
          {icon}
        </div>

      </div>

      <p className="mt-5 break-words text-[25px] font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-2 text-[11px] font-medium text-slate-400">
        {detail}
      </p>
    </div>
  );
}

/* -------------------- Financial Cards -------------------- */

function FinancialItem({
  label,
  value,
  negative = false,
}: {
  label: string;
  value: string;
  negative?: boolean;
}) {
  return (
    <div className="bg-white px-6 py-6 transition hover:bg-slate-50/70">

      <p className="text-xs font-semibold text-slate-400">{label}</p>

      <p className={`mt-3 break-words text-xl font-extrabold tracking-tight ${
        negative ? "text-rose-600" : "text-slate-900"
      }`}>
        {negative ? "−" : ""}
        {value}
      </p>

    </div>
  );
}

/* -------------------- Section Header -------------------- */

function SectionHeader({
  title,
  subtitle,
  count,
  icon,
}: {
  title: string;
  subtitle: string;
  count: number;
  icon: string;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">

      <div className="flex items-center gap-3">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-xl text-indigo-700">
          {icon}
        </div>

        <div>
          <h2 className="font-extrabold tracking-tight text-slate-900">
            {title}
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            {subtitle}
          </p>
        </div>

      </div>

      <span className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-extrabold text-slate-600">
        {count} {count === 1 ? "Record" : "Records"}
      </span>

    </div>
  );
}

/* -------------------- Status Badges -------------------- */

function Status({ value }: { value: string }) {
  const normalized = value.toLowerCase();

  let style = "border-slate-200 bg-slate-50 text-slate-600";

  if (
    ["paid", "completed", "confirmed", "booked", "payment"].includes(normalized)
  ) {
    style = "border-emerald-100 bg-emerald-50 text-emerald-700";
  } else if (
    ["pending", "partial", "new", "contacted", "opening_balance"].includes(normalized)
  ) {
    style = "border-amber-100 bg-amber-50 text-amber-700";
  } else if (
    ["cancelled", "refunded", "refund", "failed"].includes(normalized)
  ) {
    style = "border-rose-100 bg-rose-50 text-rose-700";
  }

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1.5 text-[10px] font-extrabold capitalize tracking-wide ${style}`}>
      {value.replace(/_/g, " ")}
    </span>
  );
}

/* -------------------- Empty State -------------------- */

function Empty({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">

      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-2xl ring-1 ring-slate-100">
        📂
      </div>

      <p className="mt-4 text-sm font-bold text-slate-600">
        {message}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        New records will appear here automatically.
      </p>

    </div>
  );
}

/* -------------------- Page Wrapper -------------------- */

export default function CustomerProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f6fc]">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-indigo-100 border-t-indigo-600" />
        </div>
      }
    >
      <CustomerProfileContent />
    </Suspense>
  );
}

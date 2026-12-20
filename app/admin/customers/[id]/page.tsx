"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import AdminSidebar from "@/app/components/admin/AdminSidebar";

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

  const loadCustomerData = useCallback(async () => {
    if (!customerId) return;

    setLoading(true);
    setError("");

    try {
      // 1. Check admin authentication
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/admin/login");
        return;
      }

      // 2. Fetch customer
      const { data: customerData, error: customerError } = await supabase
        .from("customers")
        .select("*")
        .eq("id", customerId)
        .single();

      if (customerError) throw customerError;

      setCustomer(customerData as Customer);

      // 3. Fetch customer's bookings
      const { data: bookingData, error: bookingError } = await supabase
        .from("bookings")
        .select("*")
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false });

      if (bookingError) throw bookingError;

      const bookingList = (bookingData || []) as Booking[];
      setBookings(bookingList);

      // 4. Fetch customer's enquiries
      const { data: enquiryData, error: enquiryError } = await supabase
        .from("enquiries")
        .select("*")
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false });

      if (enquiryError) throw enquiryError;

      setEnquiries((enquiryData || []) as Enquiry[]);

      // 5. Fetch transactions for these bookings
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

      const message =
        err instanceof Error ? err.message : "Unable to load customer details.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [customerId, router]);

  useEffect(() => {
    loadCustomerData();
  }, [loadCustomerData]);

  // Calculate transaction totals
  const financials = useMemo(() => {
    const totalPayments = transactions
      .filter(
        (transaction) =>
          transaction.transaction_type === "payment" ||
          transaction.transaction_type === "opening_balance"
      )
      .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);

    const totalRefunds = transactions
      .filter((transaction) => transaction.transaction_type === "refund")
      .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);

    const totalCollected = Math.max(0, totalPayments - totalRefunds);

    const totalBookingAmount = bookings.reduce(
      (sum, booking) => sum + Number(booking.booking_amount || 0),
      0
    );

    const outstanding = Math.max(0, totalBookingAmount - totalCollected);

    // Fully refunded bookings must not contribute to earned commission.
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
        .reduce((total, transaction) => total + Number(transaction.amount || 0), 0);

      const refunds = bookingTransactions
        .filter((transaction) => transaction.transaction_type === "refund")
        .reduce((total, transaction) => total + Number(transaction.amount || 0), 0);

      const isFullyRefunded =
        refunds > 0 &&
        refunds >= payments &&
        booking.booking_status === "Cancelled";

      return sum + (isFullyRefunded ? 0 : Number(booking.commission_amount || 0));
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f6fa]">
        <div className="text-center">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="text-sm font-medium text-slate-500">
            Loading customer profile...
          </p>
        </div>
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="min-h-screen bg-[#f5f6fa]">
        <AdminSidebar />

        <main className="min-h-screen p-5 pt-20 lg:ml-[270px] lg:p-8">
          <div className="mx-auto max-w-3xl rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
            <div className="mb-3 text-3xl">⚠️</div>
            <h2 className="text-lg font-bold text-slate-800">
              Unable to load customer
            </h2>
            <p className="mt-2 text-sm text-red-500">
              {error || "Customer not found."}
            </p>

            <button
              onClick={() => router.push("/admin/customers")}
              className="mt-6 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Back to Customers
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f6fa]">
      <AdminSidebar />

      <main className="min-h-screen p-4 pt-20 sm:p-6 lg:ml-[270px] lg:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <button
                onClick={() => router.push("/admin/customers")}
                className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600"
              >
                <span>←</span> Back to Customers
              </button>

              <h1 className="text-2xl font-bold text-slate-900">
                Customer Profile
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Customer information, bookings, enquiries and payments.
              </p>
            </div>

            <button
              onClick={loadCustomerData}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              ↻ Refresh
            </button>
          </div>

          {/* Customer information */}
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-2xl font-bold text-blue-700">
                {customer.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-col justify-between gap-3 sm:flex-row">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {customer.name}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Customer since {formatDate(customer.created_at)}
                    </p>
                  </div>

                  <a
                    href={whatsappLink(customer.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-fit items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                  >
                    <span>WhatsApp</span>
                    <span>↗</span>
                  </a>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Info label="Phone" value={customer.phone} />
                  <Info label="Email" value={customer.email || "Not provided"} />
                  <Info
                    label="Address"
                    value={customer.address || "Not provided"}
                  />
                </div>

                {customer.notes && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Customer Notes
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                      {customer.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Statistics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              title="Total Bookings"
              value={bookings.length.toString()}
              icon="✈️"
              color="blue"
            />
            <Stat
              title="Total Enquiries"
              value={enquiries.length.toString()}
              icon="📩"
              color="purple"
            />
            <Stat
              title="Amount Collected"
              value={money(financials.totalCollected)}
              icon="💰"
              color="green"
            />
            <Stat
              title="Outstanding"
              value={money(financials.outstanding)}
              icon="⏳"
              color="orange"
            />
          </section>

          {/* Financial overview */}
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Financial Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Totals based on the payment transactions recorded for this customer.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
              />
              <FinancialItem
                label="Commission Recorded"
                value={money(financials.totalCommission)}
              />
            </div>

            {transactions.length === 0 && bookings.length > 0 && (
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                No payment transactions are recorded for these bookings yet.
                The collected amount above may therefore not reflect payments
                entered only in the booking record.
              </p>
            )}
          </section>

          {/* Bookings */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <SectionHeader
              title="Booking History"
              count={bookings.length}
            />

            {bookings.length === 0 ? (
              <Empty message="No bookings linked to this customer." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Booking</th>
                      <th className="px-5 py-4 font-semibold">Route</th>
                      <th className="px-5 py-4 font-semibold">Travel Date</th>
                      <th className="px-5 py-4 font-semibold">Amount</th>
                      <th className="px-5 py-4 font-semibold">Booking Status</th>
                      <th className="px-5 py-4 font-semibold">Payment</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((booking) => (
                      <tr key={booking.id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {booking.booking_type}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {booking.booking_reference || booking.id.slice(0, 8)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-700">
                            {booking.origin}
                          </p>
                          <p className="text-xs text-slate-400">
                            to {booking.destination}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {formatDate(booking.travel_date)}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {money(booking.booking_amount)}
                        </td>

                        <td className="px-5 py-4">
                          <Status value={booking.booking_status} />
                        </td>

                        <td className="px-5 py-4">
                          <Status value={booking.payment_status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Enquiries */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <SectionHeader
              title="Enquiry History"
              count={enquiries.length}
            />

            {enquiries.length === 0 ? (
              <Empty message="No enquiries linked to this customer." />
            ) : (
              <div className="divide-y divide-slate-100">
                {enquiries.map((enquiry) => (
                  <div
                    key={enquiry.id}
                    className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {enquiry.service}
                      </p>

                      {enquiry.message && (
                        <p className="mt-1 text-sm text-slate-500">
                          {enquiry.message}
                        </p>
                      )}

                      <p className="mt-2 text-xs text-slate-400">
                        Created: {formatDateTime(enquiry.created_at)}
                      </p>

                      {enquiry.follow_up_at && (
                        <p className="mt-1 text-xs text-slate-400">
                          Follow-up: {formatDateTime(enquiry.follow_up_at)}
                        </p>
                      )}
                    </div>

                    <Status value={enquiry.status} />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Payment history */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <SectionHeader
              title="Payment & Refund History"
              count={transactions.length}
            />

            {transactions.length === 0 ? (
              <Empty message="No payment or refund transactions found." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Date</th>
                      <th className="px-5 py-4 font-semibold">Type</th>
                      <th className="px-5 py-4 font-semibold">Method</th>
                      <th className="px-5 py-4 font-semibold">Reference</th>
                      <th className="px-5 py-4 font-semibold">Amount</th>
                      <th className="px-5 py-4 font-semibold">Notes</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((transaction) => (
                      <tr key={transaction.id} className="hover:bg-slate-50">
                        <td className="px-5 py-4 text-slate-600">
                          {formatDateTime(transaction.created_at)}
                        </td>

                        <td className="px-5 py-4">
                          <Status value={transaction.transaction_type} />
                        </td>

                        <td className="px-5 py-4 capitalize text-slate-600">
                          {transaction.payment_method.replace("_", " ")}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {transaction.reference_number || "—"}
                        </td>

                        <td
                          className={`px-5 py-4 font-bold ${
                            transaction.transaction_type === "refund"
                              ? "text-red-600"
                              : "text-green-600"
                          }`}
                        >
                          {transaction.transaction_type === "refund" ? "−" : "+"}
                          {money(transaction.amount)}
                        </td>

                        <td className="max-w-[200px] truncate px-5 py-4 text-slate-500">
                          {transaction.notes || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <p className="pb-4 text-center text-xs text-slate-400">
            Customer profile · Last updated {formatDate(customer.updated_at)}
          </p>
        </div>
      </main>
    </div>
  );
}

/* -------------------- Reusable Components -------------------- */

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-medium text-slate-700">
        {value}
      </p>
    </div>
  );
}

function Stat({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string;
  icon: string;
  color: "blue" | "purple" | "green" | "orange";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    purple: "bg-purple-50 text-purple-700",
    green: "bg-green-50 text-green-700",
    orange: "bg-orange-50 text-orange-700",
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${colors[color]}`}
        >
          {icon}
        </span>
      </div>

      <p className="mt-4 break-words text-2xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}

function FinancialItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-2 break-words text-xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}

function SectionHeader({
  title,
  count,
}: {
  title: string;
  count: number;
}) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
      <h2 className="font-bold text-slate-900">{title}</h2>
      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
        {count}
      </span>
    </div>
  );
}

function Status({ value }: { value: string }) {
  const normalized = value.toLowerCase();

  let color = "bg-slate-100 text-slate-600";

  if (
    normalized === "paid" ||
    normalized === "completed" ||
    normalized === "confirmed" ||
    normalized === "booked" ||
    normalized === "payment"
  ) {
    color = "bg-green-50 text-green-700";
  } else if (
    normalized === "pending" ||
    normalized === "partial" ||
    normalized === "new" ||
    normalized === "contacted" ||
    normalized === "opening_balance"
  ) {
    color = "bg-amber-50 text-amber-700";
  } else if (
    normalized === "cancelled" ||
    normalized === "refunded" ||
    normalized === "refund"
  ) {
    color = "bg-red-50 text-red-700";
  }

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${color}`}
    >
      {value.replace("_", " ")}
    </span>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}

/* -------------------- Page Wrapper -------------------- */

export default function CustomerProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f5f6fa]">
          <div className="text-center">
            <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
            <p className="text-sm font-semibold text-slate-500">
              Loading customer profile...
            </p>
          </div>
        </div>
      }
    >
      <CustomerProfileContent />
    </Suspense>
  );
}
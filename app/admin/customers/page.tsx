
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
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

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
};

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function getWhatsAppLink(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const number = digits.length === 10 ? `91${digits}` : digits;

  return `https://wa.me/${number}`;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export default function CustomersPage() {
  const router = useRouter();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [thirtyDaysAgo, setThirtyDaysAgo] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] =
    useState<Customer | null>(null);
  const [viewCustomer, setViewCustomer] =
    useState<Customer | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadCustomers = useCallback(async () => {
    setError("");
    setRefreshing(true);

    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setCustomers((data || []) as Customer[]);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    let active = true;

    const initialise = async () => {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        router.replace("/admin/login");
        return;
      }

      await loadCustomers();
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
  }, [router, loadCustomers]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) =>
      [
        customer.name,
        customer.phone,
        customer.email || "",
        customer.address || "",
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [customers, search]);



useEffect(() => {
  setThirtyDaysAgo(Date.now() - 30 * 24 * 60 * 60 * 1000);
}, []);

const stats = useMemo(() => {
  return {
    total: customers.length,

    recent:
      thirtyDaysAgo === null
        ? 0
        : customers.filter(
            (customer) =>
              new Date(customer.created_at).getTime() >= thirtyDaysAgo
          ).length,

    withEmail: customers.filter((customer) => customer.email).length,

    results: filteredCustomers.length,
  };
}, [customers, filteredCustomers, thirtyDaysAgo]);

  function openAddModal() {
    setEditingCustomer(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEditModal(customer: Customer) {
    setEditingCustomer(customer);

    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      notes: customer.notes || "",
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  async function saveCustomer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    const name = form.name.trim();
    const phone = form.phone.trim();
    const digits = phone.replace(/\D/g, "");

    if (!name || !phone) {
      setError("Name and phone number are required.");
      return;
    }

    if (digits.length < 10 || digits.length > 15) {
      setError("Please enter a valid phone number.");
      return;
    }

    setSaving(true);
    setError("");

    const customerData = {
      name,
      phone,
      email: form.email.trim() || null,
      address: form.address.trim() || null,
      notes: form.notes.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const result = editingCustomer
      ? await supabase
          .from("customers")
          .update(customerData)
          .eq("id", editingCustomer.id)
      : await supabase
          .from("customers")
          .insert(customerData);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setModalOpen(false);
    setEditingCustomer(null);
    setForm(emptyForm);
    setSaving(false);

    setSuccess(
      editingCustomer
        ? "Customer updated successfully."
        : "Customer added successfully."
    );

    await loadCustomers();
  }

  async function deleteCustomer(customer: Customer) {
    const confirmed = window.confirm(
      `Delete ${customer.name} from the customer directory? Historical bookings and enquiries should be preserved.`
    );

    if (!confirmed || deletingId) return;

    setDeletingId(customer.id);
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("customers")
      .delete()
      .eq("id", customer.id);

    if (error) {
      setError(error.message);
    } else {
      setCustomers((current) =>
        current.filter((item) => item.id !== customer.id)
      );

      setSuccess("Customer deleted successfully.");
    }

    setDeletingId(null);
  }

  return (
    <main className="min-h-screen bg-[#f5f6fa] text-slate-800">
      <AdminSidebar />

      <section className="min-w-0 lg:ml-[270px]">

        {/* HEADER */}
        <header className="sticky top-[68px] z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl lg:top-0">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">

            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <span>Management</span>
                <span>/</span>
                <span className="text-orange-500">Customers</span>
              </div>

              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#101827]">
                Customer Directory
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Manage customer relationships and contact information.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={loadCustomers}
                disabled={refreshing}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <span className={refreshing ? "animate-spin" : ""}>
                  ↻
                </span>
                Refresh
              </button>

              <button
                onClick={openAddModal}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:shadow-orange-500/30"
              >
                <span className="text-lg">+</span>
                Add Customer
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">

          {/* ALERTS */}
          {error && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{error}</p>

              <button
                onClick={() => setError("")}
                className="font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {success && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              <p>{success}</p>

              <button
                onClick={() => setSuccess("")}
                className="font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* STATISTICS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              title="Total Customers"
              value={loading ? "..." : stats.total}
              subtitle="All registered customers"
              icon="♙"
              color="blue"
            />

            <StatCard
              title="New Customers"
              value={loading ? "..." : stats.recent}
              subtitle="Added in last 30 days"
              icon="↗"
              color="orange"
            />

            <StatCard
              title="Email Contacts"
              value={loading ? "..." : stats.withEmail}
              subtitle="Customers with email address"
              icon="@"
              color="purple"
            />

            <StatCard
              title="Search Results"
              value={loading ? "..." : stats.results}
              subtitle="Matching customers"
              icon="⌕"
              color="emerald"
            />
          </section>

          {/* CUSTOMER DIRECTORY */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">

            {/* SECTION HEADER */}
            <div className="flex flex-col gap-5 border-b border-slate-100 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">

              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-bold text-[#101827]">
                    All Customers
                  </h2>

                  <span className="rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-600">
                    {filteredCustomers.length}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  Customer records and contact details.
                </p>
              </div>

              {/* SEARCH */}
              <div className="relative w-full lg:max-w-md">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-400">
                  ⌕
                </span>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, email or address..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-10 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />

                {search && (
                  <button
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-slate-400 hover:bg-slate-200"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* LOADING */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="h-9 w-9 animate-spin rounded-full border-4 border-orange-100 border-t-orange-500" />

                <p className="mt-4 text-sm font-medium text-slate-500">
                  Loading customer directory...
                </p>
              </div>
            ) : filteredCustomers.length === 0 ? (

              /* EMPTY STATE */
              <div className="flex flex-col items-center justify-center px-6 py-20 text-center">

                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-3xl text-orange-500">
                  ♙
                </div>

                <h3 className="mt-5 text-lg font-bold text-[#101827]">
                  {search ? "No customers found" : "Your directory is empty"}
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  {search
                    ? "Try searching with another name, phone number or email."
                    : "Add your first customer and start managing your customer relationships."}
                </p>

                {!search && (
                  <button
                    onClick={openAddModal}
                    className="mt-5 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600"
                  >
                    + Add First Customer
                  </button>
                )}
              </div>
            ) : (

              <>
                {/* DESKTOP TABLE */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">

                    <thead className="bg-[#f8fafc] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4">Customer</th>
                        <th className="px-6 py-4">Contact</th>
                        <th className="px-6 py-4">Address</th>
                        <th className="px-6 py-4">Registered</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {filteredCustomers.map((customer) => (
                        <tr
                          key={customer.id}
                          className="group transition hover:bg-slate-50/80"
                        >

                          {/* CUSTOMER */}
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">

                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-orange-50 text-sm font-extrabold text-orange-600 ring-1 ring-orange-200/50">
                                {getInitials(customer.name)}
                              </div>

                              <div className="min-w-0">
                                <p className="font-bold text-[#101827]">
                                  {customer.name}
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                  ID: {customer.id.slice(0, 8).toUpperCase()}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* CONTACT */}
                          <td className="px-6 py-5">
                            <p className="font-semibold text-slate-700">
                              {customer.phone}
                            </p>

                            <p className="mt-1 max-w-[200px] truncate text-xs text-slate-400">
                              {customer.email || "No email provided"}
                            </p>
                          </td>

                          {/* ADDRESS */}
                          <td className="px-6 py-5">
                            <p className="max-w-[220px] truncate text-slate-600">
                              {customer.address || "—"}
                            </p>
                          </td>

                          {/* DATE */}
                          <td className="whitespace-nowrap px-6 py-5">
                            <p className="font-medium text-slate-600">
                              {formatDate(customer.created_at)}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              Registered customer
                            </p>
                          </td>

                          {/* ACTIONS */}
                          <td className="px-6 py-5">
                            <div className="flex justify-end gap-2">

                              {/* <button
                                onClick={() => setViewCustomer(customer)}
                                title="View customer"
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                              >
                                View
                              </button> */}

                              <button
  onClick={() => router.push(`/admin/customers/${customer.id}`)}
  title="View customer profile"
  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
>
  View Profile
</button>

                              <button
                                onClick={() => openEditModal(customer)}
                                title="Edit customer"
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                              >
                                Edit
                              </button>

                              <a
                                href={getWhatsAppLink(customer.phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="WhatsApp customer"
                                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                              >
                                WhatsApp
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE CUSTOMER CARDS */}
                <div className="grid gap-3 p-4 md:hidden">
                  {filteredCustomers.map((customer) => (
                    <article
                      key={customer.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-orange-200"
                    >

                      <div className="flex items-start gap-3">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-sm font-extrabold text-orange-600">
                          {getInitials(customer.name)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-bold text-[#101827]">
                            {customer.name}
                          </h3>

                          <p className="mt-1 text-sm text-slate-500">
                            {customer.phone}
                          </p>

                          <p className="mt-1 break-all text-xs text-slate-400">
                            {customer.email || "No email provided"}
                          </p>
                        </div>
                      </div>

                      {customer.address && (
                        <div className="mt-4 rounded-xl bg-slate-50 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Address
                          </p>

                          <p className="mt-1 text-sm text-slate-600">
                            {customer.address}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 flex items-center justify-between">
                        <p className="text-xs text-slate-400">
                          Added {formatDate(customer.created_at)}
                        </p>

                        {/* <button
                          onClick={() => setViewCustomer(customer)}
                          className="text-xs font-bold text-orange-600 hover:text-orange-700"
                        >
                          View Details →
                        </button> */}

                        <button
  onClick={() => router.push(`/admin/customers/${customer.id}`)}
  className="text-xs font-bold text-orange-600 hover:text-orange-700"
>
  View Full Profile →
</button>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2">
                        <a
                          href={getWhatsAppLink(customer.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-emerald-600 px-2 py-3 text-center text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          WhatsApp
                        </a>

                        <button
                          onClick={() => openEditModal(customer)}
                          className="rounded-lg border border-slate-200 px-2 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteCustomer(customer)}
                          disabled={deletingId === customer.id}
                          className="rounded-lg border border-red-100 px-2 py-3 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingId === customer.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* FOOTER */}
          <footer className="pb-5 text-center text-xs text-slate-400">
            Keshri Travels · Customer Management
          </footer>
        </div>
      </section>

      {/* ADD / EDIT CUSTOMER MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-white/20 bg-white shadow-2xl">

            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#f8fafc] p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-xl text-orange-500">
                  ♙
                </div>

                <div>
                  <h2 className="text-lg font-bold text-[#101827]">
                    {editingCustomer ? "Edit Customer" : "New Customer"}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Customer contact and personal information
                  </p>
                </div>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close modal"
                className="rounded-lg p-2 text-xl text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            {/* FORM */}
            <form onSubmit={saveCustomer} className="space-y-5 p-5 sm:p-6">

              {error && (
                <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Customer Name *
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Enter full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Phone Number *
                </label>

                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Email Address
                </label>

                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="customer@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Address
                </label>

                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  placeholder="Customer address"
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Internal Notes
                </label>

                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                  placeholder="Customer preferences, special requirements or additional information..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* FORM ACTIONS */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:shadow-orange-500/30 disabled:opacity-50"
                >
                  {saving
                    ? "Saving Customer..."
                    : editingCustomer
                    ? "Save Changes"
                    : "Create Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER DETAILS MODAL */}
      {viewCustomer && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setViewCustomer(null);
            }
          }}
        >
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="relative bg-[#101827] p-6 text-white">
              <button
                onClick={() => setViewCustomer(null)}
                className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>

              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500 text-xl font-black shadow-lg shadow-orange-500/20">
                  {getInitials(viewCustomer.name)}
                </div>

                <div>
                  <h2 className="text-xl font-bold">
                    {viewCustomer.name}
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    Customer ID: {viewCustomer.id.slice(0, 8).toUpperCase()}
                  </p>

                  <p className="mt-2 text-xs font-semibold text-orange-400">
                    CUSTOMER PROFILE
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-6">

              <DetailRow
                label="Phone Number"
                value={viewCustomer.phone}
              />

              <DetailRow
                label="Email Address"
                value={viewCustomer.email || "Not provided"}
              />

              <DetailRow
                label="Address"
                value={viewCustomer.address || "Not provided"}
              />

              <DetailRow
                label="Registered On"
                value={formatDate(viewCustomer.created_at)}
              />

              <DetailRow
                label="Internal Notes"
                value={viewCustomer.notes || "No notes available"}
              />

              <div className="flex gap-3 border-t border-slate-100 pt-5">
                <a
                  href={getWhatsAppLink(viewCustomer.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-bold text-white hover:bg-emerald-700"
                >
                  WhatsApp Customer
                </a>

                <button
                  onClick={() => {
                    const customer = viewCustomer;
                    setViewCustomer(null);
                    openEditModal(customer);
                  }}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/* STAT CARD */

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: string;
  color: "blue" | "orange" | "purple" | "emerald";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="group rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">
          {title}
        </p>

        <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${styles[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-5 text-3xl font-black tracking-tight text-[#101827]">
        {value}
      </p>

      <p className="mt-2 text-xs text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

/* CUSTOMER DETAIL ROW */

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-medium text-slate-700">
        {value}
      </p>
    </div>
  );
}

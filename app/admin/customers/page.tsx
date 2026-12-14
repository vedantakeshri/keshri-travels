
"use client";

import { useCallback, useEffect, useState } from "react";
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
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getWhatsAppLink(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const number = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${number}`;
}

export default function CustomersPage() {
  const router = useRouter();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] =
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

  function openAddModal() {
    setEditingCustomer(null);
    setForm(emptyForm);
    setError("");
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
    setModalOpen(true);
  }

  async function saveCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    const name = form.name.trim();
    const phone = form.phone.trim();

    if (!name || !phone) {
      setError("Name and phone number are required.");
      return;
    }

    if (!/^\+?[0-9\s-]{10,15}$/.test(phone)) {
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

    let result;

    if (editingCustomer) {
      result = await supabase
        .from("customers")
        .update(customerData)
        .eq("id", editingCustomer.id);
    } else {
      result = await supabase
        .from("customers")
        .insert(customerData);
    }

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setModalOpen(false);
    setEditingCustomer(null);
    setForm(emptyForm);
    setSaving(false);

    await loadCustomers();
  }

  async function deleteCustomer(customer: Customer) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.name}? Linked enquiries and bookings will remain, but their customer link will be removed.`
    );

    if (!confirmed || deletingId) return;

    setDeletingId(customer.id);
    setError("");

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
    }

    setDeletingId(null);
  }

  const filteredCustomers = customers.filter((customer) => {
    const query = search.toLowerCase();

    return (
      customer.name.toLowerCase().includes(query) ||
      customer.phone.toLowerCase().includes(query) ||
      (customer.email || "").toLowerCase().includes(query)
    );
  });

  return (
    <main className="min-h-screen bg-[#f5f6fa] text-slate-800">
      <div className="min-h-screen lg:flex">
        <AdminSidebar />

        <section className="min-w-0 flex-1 lg:ml-64">
          {/* HEADER */}
          <header className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur-md lg:top-0 sm:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Keshri Travels / Management
              </p>
              <h1 className="mt-1 text-xl font-bold text-slate-900">
                Customers
              </h1>
            </div>

            <div className="flex gap-2">
              <button
                onClick={loadCustomers}
                disabled={refreshing}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
              >
                {refreshing ? "Loading..." : "↻ Refresh"}
              </button>

              <button
                onClick={openAddModal}
                className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
              >
                + Add Customer
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-8">
            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                {error}
                <button
                  onClick={() => setError("")}
                  className="ml-3 font-bold underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* SUMMARY */}
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">
                    Total customers
                  </p>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
                    👥
                  </span>
                </div>

                <p className="mt-4 text-3xl font-black text-slate-900">
                  {loading ? "..." : customers.length}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  All registered customers
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">
                    Search results
                  </p>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-xl">
                    ⌕
                  </span>
                </div>

                <p className="mt-4 text-3xl font-black text-slate-900">
                  {loading ? "..." : filteredCustomers.length}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Customers matching your search
                </p>
              </div>
            </section>

            {/* CUSTOMER LIST */}
            <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-5 sm:p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Customer directory
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Manage your customer information in one place.
                </p>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="⌕ Search by name, phone or email..."
                  className="mt-5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Loading customers...
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                    👤
                  </div>

                  <h3 className="mt-4 font-bold text-slate-800">
                    {search ? "No customers found" : "No customers yet"}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {search
                      ? "Try a different name or phone number."
                      : "Add your first customer to get started."}
                  </p>

                  {!search && (
                    <button
                      onClick={openAddModal}
                      className="mt-5 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600"
                    >
                      + Add Customer
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* DESKTOP TABLE */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-6 py-4">Customer</th>
                          <th className="px-6 py-4">Phone</th>
                          <th className="px-6 py-4">Email</th>
                          <th className="px-6 py-4">Added on</th>
                          <th className="px-6 py-4">Actions</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {filteredCustomers.map((customer) => (
                          <tr key={customer.id} className="hover:bg-slate-50">
                            <td className="px-6 py-5">
                              <p className="font-bold text-slate-900">
                                {customer.name}
                              </p>
                              {customer.address && (
                                <p className="mt-1 max-w-xs truncate text-xs text-slate-400">
                                  {customer.address}
                                </p>
                              )}
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-slate-600">
                              {customer.phone}
                            </td>

                            <td className="px-6 py-5 text-slate-500">
                              {customer.email || "—"}
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-slate-500">
                              {formatDate(customer.created_at)}
                            </td>

                            <td className="px-6 py-5">
                              <div className="flex flex-wrap gap-2">
                                <a
                                  href={getWhatsAppLink(customer.phone)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  WhatsApp
                                </a>

                                <button
                                  onClick={() => openEditModal(customer)}
                                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                >
                                  Edit
                                </button>

                                <button
                                  onClick={() => deleteCustomer(customer)}
                                  disabled={deletingId === customer.id}
                                  className="rounded-lg border border-red-100 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                  {deletingId === customer.id
                                    ? "Deleting..."
                                    : "Delete"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* MOBILE CARDS */}
                  <div className="grid gap-3 p-4 md:hidden">
                    {filteredCustomers.map((customer) => (
                      <article
                        key={customer.id}
                        className="rounded-2xl border border-slate-200 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900">
                              {customer.name}
                            </h3>
                            <p className="mt-1 text-sm text-slate-500">
                              {customer.phone}
                            </p>
                          </div>

                          <span className="shrink-0 rounded-lg bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700">
                            Customer
                          </span>
                        </div>

                        {customer.email && (
                          <p className="mt-3 break-all text-sm text-slate-500">
                            {customer.email}
                          </p>
                        )}

                        {customer.address && (
                          <p className="mt-2 text-sm text-slate-500">
                            {customer.address}
                          </p>
                        )}

                        <p className="mt-3 text-xs text-slate-400">
                          Added: {formatDate(customer.created_at)}
                        </p>

                        <div className="mt-4 grid grid-cols-3 gap-2">
                          <a
                            href={getWhatsAppLink(customer.phone)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-emerald-600 px-2 py-3 text-center text-xs font-bold text-white"
                          >
                            WhatsApp
                          </a>

                          <button
                            onClick={() => openEditModal(customer)}
                            className="rounded-lg border border-slate-200 px-2 py-3 text-xs font-bold text-slate-700"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => deleteCustomer(customer)}
                            disabled={deletingId === customer.id}
                            className="rounded-lg border border-red-100 px-2 py-3 text-xs font-bold text-red-600 disabled:opacity-50"
                          >
                            {deletingId === customer.id ? "..." : "Delete"}
                          </button>
                        </div>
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

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingCustomer ? "Edit customer" : "Add new customer"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter customer contact information.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="rounded-lg px-3 py-2 text-xl text-slate-400 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveCustomer} className="space-y-4 p-5 sm:p-6">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Customer name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Enter full name"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Phone number *
                </label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Email address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="customer@example.com"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Address
                </label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  placeholder="Customer address"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                  placeholder="Additional information..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingCustomer
                    ? "Update customer"
                    : "Save customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}


// "use client";

// import { useCallback, useEffect, useState } from "react";
// import AdminSidebar from "@/app/components/admin/AdminSidebar";
// import { supabase } from "../../lib/supabase";

// type Enquiry = {
//   id: string;
//   name: string;
//   phone: string;
//   service: string;
//   message: string | null;
//   status: string;
//   follow_up_at: string | null;
//   created_at: string;
// };

// type Stats = {
//   total: number;
//   new: number;
//   contacted: number;
//   confirmed: number;
//   followUps: number;
// };

// const PAGE_SIZE = 25;

// const STATUSES = [
//   "New",
//   "Contacted",
//   "Confirmed",
//   "Completed",
//   "Cancelled",
// ];

// const SERVICES = [
//   "Flight Booking",
//   "Bus Booking",
//   "Money Transfer",
//   "PAN Card",
//   "Other Online Services",
// ];

// const statusClasses: Record<string, string> = {
//   New: "bg-blue-50 text-blue-700 ring-blue-100",
//   Contacted: "bg-amber-50 text-amber-700 ring-amber-100",
//   Confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-100",
//   Completed: "bg-green-50 text-green-700 ring-green-100",
//   Cancelled: "bg-red-50 text-red-700 ring-red-100",
// };

// function formatDate(value: string) {
//   if (!value) return "—";

//   return new Date(value).toLocaleString("en-IN", {
//     day: "2-digit",
//     month: "short",
//     year: "numeric",
//     hour: "2-digit",
//     minute: "2-digit",
//   });
// }

// function getWhatsAppUrl(phone: string) {
//   const cleaned = phone.replace(/\D/g, "");
//   const number =
//     cleaned.length === 10 ? `91${cleaned}` : cleaned;

//   return `https://wa.me/${number}`;
// }

// function StatCard({
//   label,
//   value,
//   description,
//   accent,
// }: {
//   label: string;
//   value: number;
//   description: string;
//   accent: string;
// }) {
//   return (
//     <div className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
//       <div className="flex items-center justify-between">
//         <p className="text-sm font-medium text-slate-500">{label}</p>
//         <span
//           className="h-2.5 w-2.5 rounded-full"
//           style={{ background: accent }}
//         />
//       </div>

//       <h3 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
//         {value.toLocaleString("en-IN")}
//       </h3>

//       <p className="mt-1 text-xs text-slate-400">{description}</p>
//     </div>
//   );
// }

// export default function EnquiriesPage() {
//   const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [success, setSuccess] = useState("");

//   const [search, setSearch] = useState("");
//   const [status, setStatus] = useState("");
//   const [service, setService] = useState("");
//   const [fromDate, setFromDate] = useState("");
//   const [toDate, setToDate] = useState("");

//   const [page, setPage] = useState(1);
//   const [totalCount, setTotalCount] = useState(0);
//   const [stats, setStats] = useState<Stats>({
//     total: 0,
//     new: 0,
//     contacted: 0,
//     confirmed: 0,
//     followUps: 0,
//   });

//   const [updatingId, setUpdatingId] = useState<string | null>(null);

//   const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

//   const loadStats = useCallback(async () => {
//     const today = new Date().toISOString();

//     const [all, newLeads, contacted, confirmed, followUps] =
//       await Promise.all([
//         supabase.from("enquiries").select("id", {
//           count: "exact",
//           head: true,
//         }),
//         supabase.from("enquiries").select("id", {
//           count: "exact",
//           head: true,
//         }).eq("status", "New"),
//         supabase.from("enquiries").select("id", {
//           count: "exact",
//           head: true,
//         }).eq("status", "Contacted"),
//         supabase.from("enquiries").select("id", {
//           count: "exact",
//           head: true,
//         }).eq("status", "Confirmed"),
//         supabase.from("enquiries").select("id", {
//           count: "exact",
//           head: true,
//         }).not("follow_up_at", "is", null)
//           .lte("follow_up_at", today)
//           .not("status", "in", '("Completed","Cancelled")'),
//       ]);

//     setStats({
//       total: all.count || 0,
//       new: newLeads.count || 0,
//       contacted: contacted.count || 0,
//       confirmed: confirmed.count || 0,
//       followUps: followUps.count || 0,
//     });
//   }, []);

//   const loadEnquiries = useCallback(async () => {
//     setLoading(true);
//     setError("");

//     let query = supabase
//       .from("enquiries")
//       .select("*", { count: "exact" })
//       .order("created_at", { ascending: false });

//     if (search.trim()) {
//       const term = search.trim().replace(/[,%()]/g, " ");

//       query = query.or(
//         `name.ilike.%${term}%,phone.ilike.%${term}%`
//       );
//     }

//     if (status) query = query.eq("status", status);
//     if (service) query = query.eq("service", service);

//     if (fromDate) {
//       query = query.gte(
//         "created_at",
//         `${fromDate}T00:00:00`
//       );
//     }

//     if (toDate) {
//       query = query.lt(
//         "created_at",
//         new Date(
//           new Date(`${toDate}T00:00:00`).getTime() +
//           86400000
//         ).toISOString()
//       );
//     }

//     const start = (page - 1) * PAGE_SIZE;

//     const { data, error, count } = await query.range(
//       start,
//       start + PAGE_SIZE - 1
//     );

//     if (error) {
//       setError(error.message);
//       setEnquiries([]);
//       setTotalCount(0);
//     } else {
//       setEnquiries((data || []) as Enquiry[]);
//       setTotalCount(count || 0);
//     }

//     setLoading(false);
//   }, [search, status, service, fromDate, toDate, page]);

//   useEffect(() => {
//     loadEnquiries();
//   }, [loadEnquiries]);

//   useEffect(() => {
//     loadStats();
//   }, [loadStats]);

//   const updateStatus = async (
//     id: string,
//     newStatus: string
//   ) => {
//     setUpdatingId(id);
//     setError("");
//     setSuccess("");

//     const { error } = await supabase
//       .from("enquiries")
//       .update({ status: newStatus })
//       .eq("id", id);

//     if (error) {
//       setError(error.message);
//     } else {
//       setEnquiries((current) =>
//         current.map((item) =>
//           item.id === id
//             ? { ...item, status: newStatus }
//             : item
//         )
//       );

//       setSuccess("Enquiry status updated successfully.");
//       await loadStats();
//     }

//     setUpdatingId(null);
//   };

//   const clearFilters = () => {
//     setSearch("");
//     setStatus("");
//     setService("");
//     setFromDate("");
//     setToDate("");
//     setPage(1);
//   };

//   const refresh = async () => {
//     await Promise.all([loadEnquiries(), loadStats()]);
//   };

//   return (
//     <div className="min-h-screen bg-[#f5f6fa] text-slate-800">
//       <AdminSidebar />

//       <main className="min-w-0 lg:ml-64">
//         <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 px-4 py-4 backdrop-blur-xl sm:px-8">
//           <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4">
//             <div>
//               <p className="text-xs font-semibold uppercase tracking-widest text-orange-500">
//                 Keshri Travels / Management
//               </p>
//               <h1 className="mt-1 text-xl font-black text-slate-900 sm:text-2xl">
//                 Enquiries
//               </h1>
//             </div>

//             <button
//               onClick={refresh}
//               disabled={loading}
//               className="rounded-xl bg-[#101c35] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#243e68] disabled:opacity-50"
//             >
//               {loading ? "Refreshing..." : "Refresh"}
//             </button>
//           </div>
//         </header>

//         <div className="mx-auto max-w-[1500px] space-y-7 p-4 sm:p-8">
//           {/* Hero */}
//           <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101c35] to-[#243e68] p-6 text-white shadow-lg sm:p-8">
//             <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
//             <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

//             <div className="relative z-10 max-w-3xl">
//               <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-orange-200">
//                 LEAD MANAGEMENT CENTER
//               </span>

//               <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">
//                 Enquiry Command Center
//               </h2>

//               <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
//                 Every enquiry is an opportunity. Track customer
//                 conversations, manage follow-ups and convert
//                 leads into successful bookings.
//               </p>

//               <div className="mt-6 flex flex-wrap items-center gap-3">
//                 <span className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-950/20">
//                   {stats.total.toLocaleString("en-IN")} Total Leads
//                 </span>

//                 <span className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white">
//                   {stats.followUps} Follow-ups Due
//                 </span>
//               </div>
//             </div>
//           </section>

//           {/* Stats */}
//           <section>
//             <div className="mb-4 flex items-center justify-between">
//               <div>
//                 <h2 className="text-lg font-black text-slate-900">
//                   Enquiry Overview
//                 </h2>
//                 <p className="mt-1 text-sm text-slate-500">
//                   Live status summary of your customer leads.
//                 </p>
//               </div>
//             </div>

//             <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
//               <StatCard
//                 label="Total Enquiries"
//                 value={stats.total}
//                 description="All enquiries received"
//                 accent="#101c35"
//               />

//               <StatCard
//                 label="New Enquiries"
//                 value={stats.new}
//                 description="Waiting for first contact"
//                 accent="#2563eb"
//               />

//               <StatCard
//                 label="Contacted Leads"
//                 value={stats.contacted}
//                 description="Customers already contacted"
//                 accent="#d97706"
//               />

//               <StatCard
//                 label="Confirmed Leads"
//                 value={stats.confirmed}
//                 description={`${stats.followUps} follow-ups currently due`}
//                 accent="#16a34a"
//               />
//             </div>
//           </section>

//           {/* Follow-up highlight */}
//           {stats.followUps > 0 && (
//             <section className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-5 sm:flex-row sm:items-center sm:justify-between">
//               <div>
//                 <h3 className="font-bold text-orange-900">
//                   Follow-ups need attention
//                 </h3>
//                 <p className="mt-1 text-sm text-orange-800">
//                   {stats.followUps} enquiries have a follow-up
//                   scheduled for now or earlier.
//                 </p>
//               </div>

//               <button
//                 onClick={() => {
//                   setStatus("");
//                   setPage(1);
//                   setFromDate("");
//                   setToDate("");
//                 }}
//                 className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
//               >
//                 Review Enquiries
//               </button>
//             </section>
//           )}

//           {/* Filters and table */}
//           <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
//             <div className="border-b border-slate-100 p-5 sm:p-6">
//               <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
//                 <div>
//                   <h2 className="text-lg font-black text-slate-900">
//                     All Customer Enquiries
//                   </h2>
//                   <p className="mt-1 text-sm text-slate-500">
//                     Search, filter and manage your leads.
//                   </p>
//                 </div>

//                 <span className="w-fit rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
//                   {totalCount.toLocaleString("en-IN")} Results
//                 </span>
//               </div>

//               <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
//                 <input
//                   value={search}
//                   onChange={(e) => {
//                     setSearch(e.target.value);
//                     setPage(1);
//                   }}
//                   placeholder="Search name or phone..."
//                   className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
//                 />

//                 <select
//                   value={status}
//                   onChange={(e) => {
//                     setStatus(e.target.value);
//                     setPage(1);
//                   }}
//                   className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-orange-400"
//                 >
//                   <option value="">All Statuses</option>
//                   {STATUSES.map((item) => (
//                     <option key={item} value={item}>
//                       {item}
//                     </option>
//                   ))}
//                 </select>

//                 <select
//                   value={service}
//                   onChange={(e) => {
//                     setService(e.target.value);
//                     setPage(1);
//                   }}
//                   className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-orange-400"
//                 >
//                   <option value="">All Services</option>
//                   {SERVICES.map((item) => (
//                     <option key={item} value={item}>
//                       {item}
//                     </option>
//                   ))}
//                 </select>

//                 <input
//                   type="date"
//                   value={fromDate}
//                   onChange={(e) => {
//                     setFromDate(e.target.value);
//                     setPage(1);
//                   }}
//                   aria-label="From date"
//                   className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-orange-400"
//                 />

//                 <input
//                   type="date"
//                   value={toDate}
//                   onChange={(e) => {
//                     setToDate(e.target.value);
//                     setPage(1);
//                   }}
//                   aria-label="To date"
//                   className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-orange-400"
//                 />
//               </div>

//               <div className="mt-3 flex justify-end">
//                 <button
//                   onClick={clearFilters}
//                   className="text-sm font-semibold text-orange-600 hover:text-orange-700"
//                 >
//                   Clear all filters
//                 </button>
//               </div>
//             </div>

//             {error && (
//               <div className="mx-5 mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
//                 {error}
//               </div>
//             )}

//             {success && (
//               <div className="mx-5 mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
//                 {success}
//               </div>
//             )}

//             {/* Desktop table */}
//             <div className="hidden overflow-x-auto md:block">
//               <table className="w-full text-left">
//                 <thead className="bg-slate-50">
//                   <tr>
//                     {[
//                       "Customer",
//                       "Service",
//                       "Message",
//                       "Received",
//                       "Status",
//                       "Action",
//                     ].map((heading) => (
//                       <th
//                         key={heading}
//                         className="whitespace-nowrap px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500"
//                       >
//                         {heading}
//                       </th>
//                     ))}
//                   </tr>
//                 </thead>

//                 <tbody className="divide-y divide-slate-100">
//                   {loading ? (
//                     <tr>
//                       <td colSpan={6} className="p-12 text-center text-slate-500">
//                         Loading enquiries...
//                       </td>
//                     </tr>
//                   ) : enquiries.length === 0 ? (
//                     <tr>
//                       <td colSpan={6} className="p-12 text-center">
//                         <p className="font-bold text-slate-700">
//                           No enquiries found
//                         </p>
//                         <p className="mt-1 text-sm text-slate-400">
//                           Try changing your search or filters.
//                         </p>
//                       </td>
//                     </tr>
//                   ) : (
//                     enquiries.map((item) => (
//                       <tr
//                         key={item.id}
//                         className="transition hover:bg-slate-50/80"
//                       >
//                         <td className="px-5 py-4">
//                           <p className="font-bold text-slate-800">
//                             {item.name}
//                           </p>
//                           <p className="mt-1 text-xs text-slate-500">
//                             {item.phone}
//                           </p>
//                         </td>

//                         <td className="px-5 py-4">
//                           <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
//                             {item.service}
//                           </span>
//                         </td>

//                         <td className="max-w-[220px] px-5 py-4 text-sm text-slate-500">
//                           <p className="line-clamp-2">
//                             {item.message || "No message"}
//                           </p>
//                         </td>

//                         <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
//                           {formatDate(item.created_at)}
//                         </td>

//                         <td className="px-5 py-4">
//                           <select
//                             value={item.status || "New"}
//                             disabled={updatingId === item.id}
//                             onChange={(e) =>
//                               updateStatus(item.id, e.target.value)
//                             }
//                             className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset outline-none ${
//                               statusClasses[item.status] ||
//                               "bg-slate-100 text-slate-600 ring-slate-200"
//                             }`}
//                           >
//                             {STATUSES.map((value) => (
//                               <option key={value} value={value}>
//                                 {value}
//                               </option>
//                             ))}
//                           </select>
//                         </td>

//                         <td className="px-5 py-4">
//                           <a
//                             href={getWhatsAppUrl(item.phone)}
//                             target="_blank"
//                             rel="noopener noreferrer"
//                             className="inline-flex items-center rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
//                           >
//                             WhatsApp
//                           </a>
//                         </td>
//                       </tr>
//                     ))
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             {/* Mobile cards */}
//             <div className="space-y-3 p-4 md:hidden">
//               {loading ? (
//                 <p className="py-8 text-center text-sm text-slate-500">
//                   Loading enquiries...
//                 </p>
//               ) : enquiries.length === 0 ? (
//                 <p className="py-8 text-center text-sm text-slate-500">
//                   No enquiries found.
//                 </p>
//               ) : (
//                 enquiries.map((item) => (
//                   <div
//                     key={item.id}
//                     className="rounded-2xl border border-slate-100 p-4"
//                   >
//                     <div className="flex items-start justify-between gap-3">
//                       <div>
//                         <h3 className="font-bold text-slate-900">
//                           {item.name}
//                         </h3>
//                         <p className="mt-1 text-sm text-slate-500">
//                           {item.phone}
//                         </p>
//                       </div>

//                       <span
//                         className={`rounded-full px-3 py-1 text-xs font-bold ${
//                           statusClasses[item.status] ||
//                           "bg-slate-100 text-slate-600"
//                         }`}
//                       >
//                         {item.status || "New"}
//                       </span>
//                     </div>

//                     <div className="mt-4 flex flex-wrap gap-2">
//                       <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
//                         {item.service}
//                       </span>
//                       <span className="text-xs text-slate-400">
//                         {formatDate(item.created_at)}
//                       </span>
//                     </div>

//                     {item.message && (
//                       <p className="mt-3 text-sm text-slate-500">
//                         {item.message}
//                       </p>
//                     )}

//                     <div className="mt-4 flex flex-wrap gap-2">
//                       <select
//                         value={item.status || "New"}
//                         disabled={updatingId === item.id}
//                         onChange={(e) =>
//                           updateStatus(item.id, e.target.value)
//                         }
//                         className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
//                       >
//                         {STATUSES.map((value) => (
//                           <option key={value} value={value}>
//                             {value}
//                           </option>
//                         ))}
//                       </select>

//                       <a
//                         href={getWhatsAppUrl(item.phone)}
//                         target="_blank"
//                         rel="noopener noreferrer"
//                         className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-white"
//                       >
//                         WhatsApp
//                       </a>
//                     </div>
//                   </div>
//                 ))
//               )}
//             </div>

//             {/* Pagination */}
//             <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
//               <p className="text-xs text-slate-500">
//                 {totalCount === 0
//                   ? "No records"
//                   : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
//                       page * PAGE_SIZE,
//                       totalCount
//                     )} of ${totalCount} enquiries`}
//               </p>

//               <div className="flex items-center gap-3">
//                 <button
//                   disabled={page <= 1 || loading}
//                   onClick={() => setPage((p) => p - 1)}
//                   className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
//                 >
//                   Previous
//                 </button>

//                 <span className="text-sm font-bold text-slate-700">
//                   {page} / {totalPages}
//                 </span>

//                 <button
//                   disabled={page >= totalPages || loading}
//                   onClick={() => setPage((p) => p + 1)}
//                   className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
//                 >
//                   Next
//                 </button>
//               </div>
//             </div>
//           </section>
//         </div>
//       </main>
//     </div>
//   );
// }





















"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminSidebar from "@/app/components/admin/AdminSidebar";
import { supabase } from "../../lib/supabase";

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

type Stats = {
  total: number;
  new: number;
  contacted: number;
  confirmed: number;
  followUps: number;
};

const PAGE_SIZE = 25;

const STATUSES = [
  "New",
  "Contacted",
  "Confirmed",
  "Completed",
  "Cancelled",
];

const SERVICES = [
  "Flight Booking",
  "Bus Booking",
  "Money Transfer",
  "PAN Card",
  "Other Online Services",
];

const statusClasses: Record<string, string> = {
  New: "bg-blue-50 text-blue-700 ring-blue-100",
  Contacted: "bg-amber-50 text-amber-700 ring-amber-100",
  Confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  Completed: "bg-green-50 text-green-700 ring-green-100",
  Cancelled: "bg-red-50 text-red-700 ring-red-100",
};

function formatDate(value: string) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getWhatsAppUrl(phone: string) {
  const cleaned = phone.replace(/\D/g, "");
  const number =
    cleaned.length === 10 ? `91${cleaned}` : cleaned;

  return `https://wa.me/${number}`;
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

function getPaymentStatus(amount: number, paid: number) {
  if (amount <= 0 || paid <= 0) return "Pending";
  if (paid >= amount) return "Paid";
  return "Partial";
}

function StatCard({
  label,
  value,
  description,
  accent,
}: {
  label: string;
  value: number;
  description: string;
  accent: string;
}) {
  return (
    <div className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ background: accent }}
        />
      </div>

      <h3 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
        {value.toLocaleString("en-IN")}
      </h3>

      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [service, setService] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState<Stats>({
    total: 0,
    new: 0,
    contacted: 0,
    confirmed: 0,
    followUps: 0,
  });

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [converting, setConverting] = useState(false);

  const [bookingForm, setBookingForm] = useState({
    origin: "",
    destination: "",
    travel_date: "",
    departure_time: "",
    passenger_count: "1",
    operator_name: "",
    booking_reference: "",
    booking_amount: "",
    customer_paid: "0",
    provider_cost: "0",
    commission_amount: "0",
    payment_method: "upi",
    payment_reference: "",
    notes: "",
  });

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const loadStats = useCallback(async () => {
    const today = new Date().toISOString();

    const [all, newLeads, contacted, confirmed, followUps] =
      await Promise.all([
        supabase.from("enquiries").select("id", {
          count: "exact",
          head: true,
        }),
        supabase.from("enquiries").select("id", {
          count: "exact",
          head: true,
        }).eq("status", "New"),
        supabase.from("enquiries").select("id", {
          count: "exact",
          head: true,
        }).eq("status", "Contacted"),
        supabase.from("enquiries").select("id", {
          count: "exact",
          head: true,
        }).eq("status", "Confirmed"),
        supabase.from("enquiries").select("id", {
          count: "exact",
          head: true,
        }).not("follow_up_at", "is", null)
          .lte("follow_up_at", today)
          .not("status", "in", '("Completed","Cancelled")'),
      ]);

    setStats({
      total: all.count || 0,
      new: newLeads.count || 0,
      contacted: contacted.count || 0,
      confirmed: confirmed.count || 0,
      followUps: followUps.count || 0,
    });
  }, []);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");

    let query = supabase
      .from("enquiries")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (search.trim()) {
      const term = search.trim().replace(/[,%()]/g, " ");

      query = query.or(
        `name.ilike.%${term}%,phone.ilike.%${term}%`
      );
    }

    if (status) query = query.eq("status", status);
    if (service) query = query.eq("service", service);

    if (fromDate) {
      query = query.gte(
        "created_at",
        `${fromDate}T00:00:00`
      );
    }

    if (toDate) {
      query = query.lt(
        "created_at",
        new Date(
          new Date(`${toDate}T00:00:00`).getTime() +
          86400000
        ).toISOString()
      );
    }

    const start = (page - 1) * PAGE_SIZE;

    const { data, error, count } = await query.range(
      start,
      start + PAGE_SIZE - 1
    );

    if (error) {
      setError(error.message);
      setEnquiries([]);
      setTotalCount(0);
    } else {
      setEnquiries((data || []) as Enquiry[]);
      setTotalCount(count || 0);
    }

    setLoading(false);
  }, [search, status, service, fromDate, toDate, page]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const updateStatus = async (
    id: string,
    newStatus: string
  ) => {
    setUpdatingId(id);
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("enquiries")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      setEnquiries((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, status: newStatus }
            : item
        )
      );

      setSuccess("Enquiry status updated successfully.");
      await loadStats();
    }

    setUpdatingId(null);
  };

  const handleConvertToBooking = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedEnquiry) return;

    setError("");
    setSuccess("");

    const enquiry = selectedEnquiry;
    const bookingType =
      enquiry.service === "Flight Booking" ? "Flight" : "Bus";
    const customerName = enquiry.name.trim();
    const customerPhone = normalizePhone(enquiry.phone);

    const amount = Number(bookingForm.booking_amount);
    const paid = Number(bookingForm.customer_paid || 0);
    const providerCost = Number(bookingForm.provider_cost || 0);
    const commission = Number(bookingForm.commission_amount || 0);
    const passengers = Number(bookingForm.passenger_count);

    if (customerPhone.length !== 10) {
      setError("The enquiry does not contain a valid 10-digit Indian mobile number.");
      return;
    }

    if (!customerName) {
      setError("Customer name is missing from this enquiry.");
      return;
    }

    if (!bookingForm.origin.trim() || !bookingForm.destination.trim()) {
      setError("Please enter the journey origin and destination.");
      return;
    }

    if (!bookingForm.travel_date) {
      setError("Please select the travel date.");
      return;
    }

    if (
      ![amount, paid, providerCost, commission].every(
        (value) => Number.isFinite(value) && value >= 0
      )
    ) {
      setError("Please enter valid non-negative amounts.");
      return;
    }

    if (paid > amount) {
      setError("Initial payment cannot exceed the booking amount.");
      return;
    }

    if (!Number.isInteger(passengers) || passengers < 1) {
      setError("Please enter a valid passenger count.");
      return;
    }

    setConverting(true);
    let createdBookingId: string | null = null;

    try {
      // Prevent accidentally converting the same enquiry twice.
      const { data: existingBooking, error: existingBookingError } =
        await supabase
          .from("bookings")
          .select("id")
          .eq("enquiry_id", enquiry.id)
          .limit(1)
          .maybeSingle();

      if (existingBookingError) throw existingBookingError;

      if (existingBooking) {
        throw new Error(
          "A booking is already linked to this enquiry. Check the Bookings page before trying again."
        );
      }

      // Find an existing customer by normalized phone number.
      const { data: existingCustomers, error: customerSearchError } =
        await supabase
          .from("customers")
          .select("id, name, phone")
          .eq("phone", customerPhone)
          .limit(2);

      if (customerSearchError) throw customerSearchError;

      if (existingCustomers && existingCustomers.length > 1) {
        throw new Error(
          "Multiple customers have this phone number. Resolve duplicate customer records first."
        );
      }

      let customerId: string;

      if (existingCustomers && existingCustomers.length === 1) {
        const existingCustomer = existingCustomers[0];

        if (
          existingCustomer.name.trim().toLowerCase() !==
          customerName.toLowerCase()
        ) {
          throw new Error(
            `This phone number already belongs to ${existingCustomer.name}. Verify the customer before converting.`
          );
        }

        customerId = existingCustomer.id;
      } else {
        const { data: newCustomer, error: customerInsertError } =
          await supabase
            .from("customers")
            .insert({ name: customerName, phone: customerPhone })
            .select("id")
            .single();

        if (customerInsertError) throw customerInsertError;
        customerId = newCustomer.id;
      }

      // Create booking and retain enquiry_id to prevent duplicate conversion.
      const { data: newBooking, error: bookingError } = await supabase
        .from("bookings")
        .insert({
          enquiry_id: enquiry.id,
          customer_id: customerId,
          customer_name: customerName,
          customer_phone: customerPhone,
          booking_type: bookingType,
          origin: bookingForm.origin.trim(),
          destination: bookingForm.destination.trim(),
          travel_date: bookingForm.travel_date,
          departure_time: bookingForm.departure_time || null,
          passenger_count: passengers,
          operator_name: bookingForm.operator_name.trim() || null,
          booking_reference: bookingForm.booking_reference.trim() || null,
          booking_amount: amount,
          customer_paid: paid,
          provider_cost: providerCost,
          commission_amount: commission,
          payment_status: getPaymentStatus(amount, paid),
          notes: bookingForm.notes.trim() || null,
        })
        .select("id")
        .single();

      if (bookingError) throw bookingError;
      createdBookingId = newBooking.id;

      // Record the initial payment only when money was actually received.
      if (paid > 0) {
        const { error: paymentError } = await supabase
          .from("payment_transactions")
          .insert({
            booking_id: newBooking.id,
            transaction_type: "payment",
            amount: paid,
            payment_method: bookingForm.payment_method,
            reference_number: bookingForm.payment_reference.trim() || null,
            notes: "Initial payment recorded during enquiry conversion.",
          });

        if (paymentError) {
          throw new Error(
            `Booking ${newBooking.id} was created, but the initial payment failed: ${paymentError.message}. Check the booking and payment history before retrying.`
          );
        }
      }

      // Link the enquiry to the same customer and confirm it.
      const { error: enquiryUpdateError } = await supabase
        .from("enquiries")
        .update({ customer_id: customerId, status: "Confirmed" })
        .eq("id", enquiry.id);

      if (enquiryUpdateError) {
        throw new Error(
          `Booking ${newBooking.id} was created, but the enquiry update failed: ${enquiryUpdateError.message}. Check the records before retrying.`
        );
      }

      setSuccess(
        `Enquiry converted into a ${bookingType.toLowerCase()} booking successfully.`
      );
      setSelectedEnquiry(null);
      setBookingForm({
        origin: "",
        destination: "",
        travel_date: "",
        departure_time: "",
        passenger_count: "1",
        operator_name: "",
        booking_reference: "",
        booking_amount: "",
        customer_paid: "0",
        provider_cost: "0",
        commission_amount: "0",
        payment_method: "upi",
        payment_reference: "",
        notes: "",
      });

      await Promise.all([loadEnquiries(), loadStats()]);
    } catch (err: unknown) {
      console.error("Enquiry conversion error:", err);
      setError(
        err instanceof Error
          ? err.message
          : createdBookingId
            ? `Booking ${createdBookingId} was created, but a later step failed. Check records before retrying.`
            : "Something went wrong while converting the enquiry."
      );
    } finally {
      setConverting(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setService("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const refresh = async () => {
    await Promise.all([loadEnquiries(), loadStats()]);
  };

  return (
    <div className="min-h-screen bg-[#f5f6fa] text-slate-800">
      <AdminSidebar />

      <main className="min-w-0 lg:ml-[270px]">
        <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 px-4 py-4 backdrop-blur-xl sm:px-8">
          <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-orange-500">
                Keshri Travels / Management
              </p>
              <h1 className="mt-1 text-xl font-black text-slate-900 sm:text-2xl">
                Enquiries
              </h1>
            </div>

            <button
              onClick={refresh}
              disabled={loading}
              className="rounded-xl bg-[#101c35] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#243e68] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] space-y-7 p-4 sm:p-8">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101c35] to-[#243e68] p-6 text-white shadow-lg sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

            <div className="relative z-10 max-w-3xl">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-orange-200">
                LEAD MANAGEMENT CENTER
              </span>

              <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">
                Enquiry Command Center
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                Every enquiry is an opportunity. Track customer
                conversations, manage follow-ups and convert
                leads into successful bookings.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-950/20">
                  {stats.total.toLocaleString("en-IN")} Total Leads
                </span>

                <span className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white">
                  {stats.followUps} Follow-ups Due
                </span>
              </div>
            </div>
          </section>

          {/* Stats */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Enquiry Overview
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Live status summary of your customer leads.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total Enquiries"
                value={stats.total}
                description="All enquiries received"
                accent="#101c35"
              />

              <StatCard
                label="New Enquiries"
                value={stats.new}
                description="Waiting for first contact"
                accent="#2563eb"
              />

              <StatCard
                label="Contacted Leads"
                value={stats.contacted}
                description="Customers already contacted"
                accent="#d97706"
              />

              <StatCard
                label="Confirmed Leads"
                value={stats.confirmed}
                description={`${stats.followUps} follow-ups currently due`}
                accent="#16a34a"
              />
            </div>
          </section>

          {/* Follow-up highlight */}
          {stats.followUps > 0 && (
            <section className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-bold text-orange-900">
                  Follow-ups need attention
                </h3>
                <p className="mt-1 text-sm text-orange-800">
                  {stats.followUps} enquiries have a follow-up
                  scheduled for now or earlier.
                </p>
              </div>

              <button
                onClick={() => {
                  setStatus("");
                  setPage(1);
                  setFromDate("");
                  setToDate("");
                }}
                className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
              >
                Review Enquiries
              </button>
            </section>
          )}

          {/* Filters and table */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    All Customer Enquiries
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Search, filter and manage your leads.
                  </p>
                </div>

                <span className="w-fit rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                  {totalCount.toLocaleString("en-IN")} Results
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name or phone..."
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />

                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="">All Statuses</option>
                  {STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <select
                  value={service}
                  onChange={(e) => {
                    setService(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="">All Services</option>
                  {SERVICES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                  aria-label="From date"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-orange-400"
                />

                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  aria-label="To date"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  onClick={clearFilters}
                  className="text-sm font-semibold text-orange-600 hover:text-orange-700"
                >
                  Clear all filters
                </button>
              </div>
            </div>

            {error && (
              <div className="mx-5 mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mx-5 mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
                {success}
              </div>
            )}

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-slate-50">
                  <tr>
                    {[
                      "Customer",
                      "Service",
                      "Message",
                      "Received",
                      "Status",
                      "Action",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="whitespace-nowrap px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="p-12 text-center text-slate-500">
                        Loading enquiries...
                      </td>
                    </tr>
                  ) : enquiries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-12 text-center">
                        <p className="font-bold text-slate-700">
                          No enquiries found
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          Try changing your search or filters.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    enquiries.map((item) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-800">
                            {item.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.phone}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                            {item.service}
                          </span>
                        </td>

                        <td className="max-w-[220px] px-5 py-4 text-sm text-slate-500">
                          <p className="line-clamp-2">
                            {item.message || "No message"}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="px-5 py-4">
                          <select
                            value={item.status || "New"}
                            disabled={updatingId === item.id}
                            onChange={(e) =>
                              updateStatus(item.id, e.target.value)
                            }
                            className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset outline-none ${
                              statusClasses[item.status] ||
                              "bg-slate-100 text-slate-600 ring-slate-200"
                            }`}
                          >
                            {STATUSES.map((value) => (
                              <option key={value} value={value}>
                                {value}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-5 py-4">
                          <a
                            href={getWhatsAppUrl(item.phone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                          >
                            WhatsApp
                          </a>
                          {(item.service === "Flight Booking" ||
                            item.service === "Bus Booking") && (
                            <button
                              type="button"
                              disabled={item.status === "Confirmed"}
                              onClick={() => {
                                setError("");
                                setSuccess("");
                                setSelectedEnquiry(item);
                              }}
                              className="ml-2 rounded-xl bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {item.status === "Confirmed" ? "Confirmed" : "Convert"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 p-4 md:hidden">
              {loading ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Loading enquiries...
                </p>
              ) : enquiries.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No enquiries found.
                </p>
              ) : (
                enquiries.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-100 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {item.phone}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          statusClasses[item.status] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.status || "New"}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                        {item.service}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatDate(item.created_at)}
                      </span>
                    </div>

                    {item.message && (
                      <p className="mt-3 text-sm text-slate-500">
                        {item.message}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      <select
                        value={item.status || "New"}
                        disabled={updatingId === item.id}
                        onChange={(e) =>
                          updateStatus(item.id, e.target.value)
                        }
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      >
                        {STATUSES.map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>

                      <a
                        href={getWhatsAppUrl(item.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-white"
                      >
                        WhatsApp
                      </a>
                      {(item.service === "Flight Booking" ||
                        item.service === "Bus Booking") && (
                        <button
                          type="button"
                          disabled={item.status === "Confirmed"}
                          onClick={() => {
                            setError("");
                            setSuccess("");
                            setSelectedEnquiry(item);
                          }}
                          className="rounded-xl bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700 disabled:opacity-40"
                        >
                          {item.status === "Confirmed" ? "Confirmed" : "Convert"}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                {totalCount === 0
                  ? "No records"
                  : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                      page * PAGE_SIZE,
                      totalCount
                    )} of ${totalCount} enquiries`}
              </p>

              <div className="flex items-center gap-3">
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm font-bold text-slate-700">
                  {page} / {totalPages}
                </span>

                <button
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>


{/* Convert Enquiry to Booking Modal */}
{selectedEnquiry && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">

    {/* Modal Container */}
    <div className="flex max-h-[calc(100dvh-24px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-white shadow-2xl sm:max-h-[calc(100dvh-48px)] sm:rounded-3xl">

      {/* Modal Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-white shadow-md shadow-orange-500/20">
            <span className="text-xl">✈</span>
          </div>

          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Create Booking
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Convert enquiry into a confirmed booking
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={converting}
          onClick={() => setSelectedEnquiry(null)}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-lg text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
        >
          ×
        </button>
      </div>

      {/* Scrollable Form */}
      <form
        onSubmit={handleConvertToBooking}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain bg-slate-50/50 p-4 sm:space-y-6 sm:p-7">

          {/* Customer Header */}
          <div className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50 via-white to-white p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-lg font-bold text-white shadow-md shadow-orange-500/20">
              {selectedEnquiry.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-orange-600">
                Customer Enquiry
              </p>

              <h3 className="mt-1 truncate text-base font-bold text-slate-900">
                {selectedEnquiry.name}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {selectedEnquiry.phone}
              </p>
            </div>

            <span className="shrink-0 rounded-full border border-orange-200 bg-white px-3 py-1.5 text-xs font-bold text-orange-700">
              {selectedEnquiry.service === "Flight Booking"
                ? "✈ Flight"
                : "🚌 Bus"}
            </span>
          </div>

          {/* Journey Details */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <span className="text-lg">✈</span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Journey Details
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Customer travel information
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">

              {/* Origin */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Origin <span className="text-orange-500">*</span>
                </label>

                <input
                  required
                  value={bookingForm.origin}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, origin: e.target.value })
                  }
                  placeholder="e.g. Patna"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Destination */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Destination <span className="text-orange-500">*</span>
                </label>

                <input
                  required
                  value={bookingForm.destination}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      destination: e.target.value,
                    })
                  }
                  placeholder="e.g. Delhi"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Travel Date */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Travel Date <span className="text-orange-500">*</span>
                </label>

                <input
                  type="date"
                  required
                  value={bookingForm.travel_date}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      travel_date: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Departure Time */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Departure Time
                </label>

                <input
                  type="time"
                  value={bookingForm.departure_time}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      departure_time: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Passenger Count */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Passenger Count <span className="text-orange-500">*</span>
                </label>

                <input
                  type="number"
                  min="1"
                  required
                  value={bookingForm.passenger_count}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      passenger_count: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Operator */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Operator Name
                </label>

                <input
                  value={bookingForm.operator_name}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      operator_name: e.target.value,
                    })
                  }
                  placeholder="Airline or bus operator"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Booking Reference */}
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Booking Reference
                </label>

                <input
                  value={bookingForm.booking_reference}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      booking_reference: e.target.value,
                    })
                  }
                  placeholder="PNR / Ticket reference"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

            </div>
          </section>

          {/* Financial Details */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <span className="text-lg font-bold">₹</span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Financial Details
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Booking amount, payments and commission
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">

              {/* Booking Amount */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Booking Amount (₹) <span className="text-orange-500">*</span>
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={bookingForm.booking_amount}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      booking_amount: e.target.value,
                    })
                  }
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Initial Paid */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Initial Amount Paid (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={bookingForm.customer_paid}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      customer_paid: e.target.value,
                    })
                  }
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Provider Cost */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Provider Cost (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={bookingForm.provider_cost}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      provider_cost: e.target.value,
                    })
                  }
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Commission */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Commission (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={bookingForm.commission_amount}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      commission_amount: e.target.value,
                    })
                  }
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Payment Method
                </label>

                <select
                  value={bookingForm.payment_method}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      payment_method: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                >
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="card">Card</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Payment Reference */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Payment Reference
                </label>

                <input
                  value={bookingForm.payment_reference}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      payment_reference: e.target.value,
                    })
                  }
                  placeholder="Transaction ID (optional)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                />
              </div>

            </div>
          </section>

          {/* Additional Notes */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
              Additional Notes
            </label>

            <textarea
              rows={3}
              value={bookingForm.notes}
              onChange={(e) =>
                setBookingForm({
                  ...bookingForm,
                  notes: e.target.value,
                })
              }
              placeholder="Special requirements or booking instructions..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
            />
          </section>

        </div>

        {/* Sticky Footer */}
        <div className="z-10 flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">

          <button
            type="button"
            disabled={converting}
            onClick={() => setSelectedEnquiry(null)}
            className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={converting}
            className="rounded-xl bg-orange-500 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-500/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {converting ? "Creating Booking..." : "Create Booking →"}
          </button>

        </div>
      </form>
    </div>
  </div>
)}

    </div>
  );
}


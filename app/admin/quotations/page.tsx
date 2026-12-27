"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import AdminSidebar from "@/app/components/admin/AdminSidebar";
import AdminHeader from "@/app/components/admin/AdminHeader";
import { supabase } from "../../lib/supabase";
import jsPDF from "jspdf";
import {
  Plus,
  Trash2,
  FileText,
  Download,
  MessageCircle,
  Search,
  Pencil,
  X,
  Calculator,
  RefreshCw,
} from "lucide-react";

type QuotationStatus =
  | "Draft"
  | "Sent"
  | "Accepted"
  | "Rejected"
  | "Expired";

type QuotationItem = {
  id?: string;
  category: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
};

type Quotation = {
  id: string;
  quotation_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  destination: string;
  travel_start_date: string | null;
  travel_end_date: string | null;
  adults: number;
  children: number;
  duration: string | null;
  itinerary: string | null;
  inclusions: string | null;
  exclusions: string | null;
  terms_conditions: string | null;
  subtotal: number;
  profit_type: "percentage" | "fixed";
  profit_value: number;
  profit_amount: number;
  total_amount: number;
  status: QuotationStatus;
  created_at: string;
};

const CATEGORIES = [
  "Hotel",
  "Transport",
  "Meals",
  "Sightseeing",
  "Guide",
  "Flight",
  "Train",
  "Other",
];

const STATUSES: QuotationStatus[] = [
  "Draft",
  "Sent",
  "Accepted",
  "Rejected",
  "Expired",
];

const emptyItem = (): QuotationItem => ({
  category: "Hotel",
  description: "",
  quantity: 1,
  unit_price: 0,
  total_price: 0,
});

const initialForm = {
  customer_name: "",
  customer_phone: "",
  customer_email: "",
  destination: "",
  travel_start_date: "",
  travel_end_date: "",
  adults: "2",
  children: "0",
  duration: "",
  itinerary: "",
  inclusions: "",
  exclusions: "",
  terms_conditions:
    "Prices are subject to availability. Any additional expenses not mentioned in the inclusions will be charged separately.",
  profit_type: "percentage" as "percentage" | "fixed",
  profit_value: "20",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

const labelClass =
  "mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500";

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const numberValue = (value: string | number) =>
  Math.max(0, Number(value) || 0);

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [form, setForm] = useState(initialForm);
  const [items, setItems] = useState<QuotationItem[]>([emptyItem()]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum + numberValue(item.quantity) * numberValue(item.unit_price),
        0
      ),
    [items]
  );

  const profitAmount = useMemo(() => {
    const value = numberValue(form.profit_value);
    return form.profit_type === "percentage"
      ? (subtotal * value) / 100
      : value;
  }, [subtotal, form.profit_type, form.profit_value]);

  const totalAmount = subtotal + profitAmount;

  const loadQuotations = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("quotations")
      .select("*")
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setQuotations([]);
    } else {
      setQuotations((data || []) as Quotation[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadQuotations();
  }, [loadQuotations]);

  const filteredQuotations = useMemo(() => {
    const term = search.trim().toLowerCase();

    return quotations.filter((quotation) => {
      const matchesSearch =
        !term ||
        quotation.customer_name.toLowerCase().includes(term) ||
        quotation.customer_phone.includes(term) ||
        quotation.destination.toLowerCase().includes(term) ||
        quotation.quotation_number.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" || quotation.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [quotations, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: quotations.length,
      draft: quotations.filter((q) => q.status === "Draft").length,
      sent: quotations.filter((q) => q.status === "Sent").length,
      accepted: quotations.filter((q) => q.status === "Accepted").length,
      value: quotations
        .filter((q) => q.status === "Accepted")
        .reduce((sum, q) => sum + Number(q.total_amount || 0), 0),
    }),
    [quotations]
  );

  const updateForm = (key: keyof typeof initialForm, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const updateItem = (
    index: number,
    key: keyof QuotationItem,
    value: string
  ) => {
    setItems((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        const updated = {
          ...item,
          [key]:
            key === "quantity" || key === "unit_price"
              ? numberValue(value)
              : value,
        };

        updated.total_price =
          numberValue(updated.quantity) * numberValue(updated.unit_price);

        return updated;
      })
    );
  };

  const resetForm = () => {
    setForm(initialForm);
    setItems([emptyItem()]);
    setEditingId(null);
    setError("");
  };

  const openNewQuotation = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditQuotation = async (quotation: Quotation) => {
    setError("");

    const { data, error: itemError } = await supabase
      .from("quotation_items")
      .select("*")
      .eq("quotation_id", quotation.id)
      .order("created_at", { ascending: true });

    if (itemError) {
      setError(itemError.message);
      return;
    }

    setEditingId(quotation.id);
    setForm({
      customer_name: quotation.customer_name || "",
      customer_phone: quotation.customer_phone || "",
      customer_email: quotation.customer_email || "",
      destination: quotation.destination || "",
      travel_start_date: quotation.travel_start_date || "",
      travel_end_date: quotation.travel_end_date || "",
      adults: String(quotation.adults ?? 2),
      children: String(quotation.children ?? 0),
      duration: quotation.duration || "",
      itinerary: quotation.itinerary || "",
      inclusions: quotation.inclusions || "",
      exclusions: quotation.exclusions || "",
      terms_conditions: quotation.terms_conditions || "",
      profit_type: quotation.profit_type || "percentage",
      profit_value: String(quotation.profit_value ?? 0),
    });

    setItems(
      data?.length
        ? data.map((item) => ({
            id: item.id,
            category: item.category,
            description: item.description,
            quantity: Number(item.quantity),
            unit_price: Number(item.unit_price),
            total_price: Number(item.total_price),
          }))
        : [emptyItem()]
    );

    setModalOpen(true);
  };

  const saveQuotation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.customer_name.trim() || !form.customer_phone.trim()) {
      setError("Customer name aur phone number required hain.");
      return;
    }

    if (!form.destination.trim()) {
      setError("Destination enter karo.");
      return;
    }

    const validItems = items.filter(
      (item) => item.description.trim() && numberValue(item.quantity) > 0
    );

    if (!validItems.length) {
      setError("Kam se kam ek expense item add karo.");
      return;
    }

    setSaving(true);

    const quotationPayload = {
      customer_name: form.customer_name.trim(),
      customer_phone: form.customer_phone.trim(),
      customer_email: form.customer_email.trim() || null,
      destination: form.destination.trim(),
      travel_start_date: form.travel_start_date || null,
      travel_end_date: form.travel_end_date || null,
      adults: numberValue(form.adults),
      children: numberValue(form.children),
      duration: form.duration.trim() || null,
      itinerary: form.itinerary.trim() || null,
      inclusions: form.inclusions.trim() || null,
      exclusions: form.exclusions.trim() || null,
      terms_conditions: form.terms_conditions.trim() || null,
      subtotal,
      profit_type: form.profit_type,
      profit_value: numberValue(form.profit_value),
      profit_amount: profitAmount,
      total_amount: totalAmount,
    };

    let quotationId = editingId;
    let saveError: string | null = null;

    if (editingId) {
      const { error: updateError } = await supabase
        .from("quotations")
        .update(quotationPayload)
        .eq("id", editingId);

      if (updateError) saveError = updateError.message;
    } else {
      const { data, error: insertError } = await supabase
        .from("quotations")
        .insert(quotationPayload)
        .select("id")
        .single();

      if (insertError) {
        saveError = insertError.message;
      } else {
        quotationId = data.id;
      }
    }

    if (saveError || !quotationId) {
      setError(saveError || "Quotation save nahi ho paya.");
      setSaving(false);
      return;
    }

    // Replace all line items so edits cannot leave stale expenses.
    if (editingId) {
      const { error: deleteError } = await supabase
        .from("quotation_items")
        .delete()
        .eq("quotation_id", quotationId);

      if (deleteError) {
        setError(
          `Quotation update ho gaya, lekin purane items delete nahi hue: ${deleteError.message}`
        );
        setSaving(false);
        await loadQuotations();
        return;
      }
    }

    const itemPayload = validItems.map((item) => ({
      quotation_id: quotationId,
      category: item.category,
      description: item.description.trim(),
      quantity: numberValue(item.quantity),
      unit_price: numberValue(item.unit_price),
      total_price:
        numberValue(item.quantity) * numberValue(item.unit_price),
    }));

    const { error: itemsError } = await supabase
      .from("quotation_items")
      .insert(itemPayload);

    if (itemsError) {
      setError(
        `Quotation record save ho gaya, lekin expenses save nahi hue: ${itemsError.message}`
      );
      setSaving(false);
      await loadQuotations();
      return;
    }

    setSuccess(editingId ? "Quotation updated." : "Quotation created.");
    setModalOpen(false);
    resetForm();
    await loadQuotations();
    setSaving(false);
  };

  const updateStatus = async (
    quotationId: string,
    status: QuotationStatus
  ) => {
    const { error: updateError } = await supabase
      .from("quotations")
      .update({ status })
      .eq("id", quotationId);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSuccess("Quotation status updated.");
    await loadQuotations();
  };

  const deleteQuotation = async (quotation: Quotation) => {
    if (
      !window.confirm(
        `Delete quotation ${quotation.quotation_number}? This cannot be undone.`
      )
    ) {
      return;
    }

    const { error: deleteError } = await supabase
      .from("quotations")
      .delete()
      .eq("id", quotation.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setSuccess("Quotation deleted.");
    await loadQuotations();
  };

  const getQuotationItems = async (quotationId: string) => {
    const { data, error: itemError } = await supabase
      .from("quotation_items")
      .select("*")
      .eq("quotation_id", quotationId)
      .order("created_at", { ascending: true });

    if (itemError) throw new Error(itemError.message);
    return data || [];
  };








const downloadPDF = async (quotation: Quotation) => {
  try {
    // Fetch expense items
    const quotationItems = await getQuotationItems(quotation.id);

    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const left = 15;
    const right = pageWidth - 15;
    const contentWidth = pageWidth - 30;

    const footerY = pageHeight - 12;
    const bottomLimit = footerY - 12;

    let y = 20;

    // ==================================
    // LOAD NOTO SANS FONTS
    // ==================================

    const loadFont = async (url: string) => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Font file not found: ${url}`);
      }

      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      let binary = "";
      const chunkSize = 0x8000;

      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(
          ...bytes.subarray(i, i + chunkSize)
        );
      }

      return btoa(binary);
    };

    const regularFont = await loadFont(
      "/fonts/NotoSans-Regular.ttf"
    );

    const boldFont = await loadFont(
      "/fonts/NotoSans-Bold.ttf"
    );

    pdf.addFileToVFS("NotoSans-Regular.ttf", regularFont);
    pdf.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");

    pdf.addFileToVFS("NotoSans-Bold.ttf", boldFont);
    pdf.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");

    // ==================================
    // CURRENCY FORMAT
    // ==================================

    const formatINR = (amount: number) => {
      return `₹ ${new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0,
      }).format(Number(amount) || 0)}`;
    };

    // ==================================
    // FONT HELPERS
    // ==================================

    const setRegular = (size = 10) => {
      pdf.setFont("NotoSans", "normal");
      pdf.setFontSize(size);
      pdf.setTextColor(51, 65, 85);
    };

    const setBold = (size = 10) => {
      pdf.setFont("NotoSans", "bold");
      pdf.setFontSize(size);
      pdf.setTextColor(15, 35, 65);
    };

    // ==================================
    // PAGE HELPERS
    // ==================================

    const addNewPage = () => {
      pdf.addPage();
      y = 20;
    };

    const addPageIfNeeded = (height: number) => {
      if (y + height > bottomLimit) {
        addNewPage();
        return true;
      }

      return false;
    };

    const addWrapped = (
      text: string,
      x = left,
      maxWidth = contentWidth
    ) => {
      const lines = pdf.splitTextToSize(text || "-", maxWidth);

      for (const line of lines) {
        addPageIfNeeded(7);
        setRegular(9.5);
        pdf.text(line, x, y);
        y += 6;
      }
    };

    const addLine = () => {
      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.3);
      pdf.line(left, y, right, y);
      y += 9;
    };

    // ==================================
    // HEADER
    // ==================================

    pdf.setFillColor(15, 35, 65);
    pdf.rect(0, 0, pageWidth, 45, "F");

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("NotoSans", "bold");
    pdf.setFontSize(21);

    pdf.text("KESHRI TRAVELS", left, 20);

    pdf.setFont("NotoSans", "normal");
    pdf.setFontSize(10);

    pdf.text("TRAVEL QUOTATION", left, 30);

    pdf.text(
      quotation.quotation_number,
      right,
      30,
      { align: "right" }
    );

    pdf.setDrawColor(20, 184, 166);
    pdf.setLineWidth(1.2);
    pdf.line(left, 38, 65, 38);

    // ==================================
    // CUSTOMER DETAILS
    // ==================================

    y = 58;

    setBold(12);
    pdf.text("CUSTOMER DETAILS", left, y);

    y += 10;

    const details = [
      `Customer: ${quotation.customer_name}`,
      `Phone: ${quotation.customer_phone}`,
      ...(quotation.customer_email
        ? [`Email: ${quotation.customer_email}`]
        : []),
      `Destination: ${quotation.destination}`,
      `Travel dates: ${
        quotation.travel_start_date || "TBD"
      } to ${quotation.travel_end_date || "TBD"}`,
      `Travellers: ${quotation.adults} Adults, ${quotation.children} Children`,
    ];

    for (const detail of details) {
      addWrapped(detail);
    }

    y += 3;
    addLine();

    // ==================================
    // SECTION HELPER
    // ==================================

    const addSection = (
      heading: string,
      content: string | null
    ) => {
      if (!content || !content.trim()) return;

      const lines = pdf.splitTextToSize(
        content,
        contentWidth
      );

      addPageIfNeeded(14);

      setBold(10);
      pdf.text(heading, left, y);

      y += 8;

      setRegular(9);

      for (const line of lines) {
        addPageIfNeeded(7);
        pdf.text(line, left, y);
        y += 6;
      }

      y += 5;
    };

    // ==================================
    // PACKAGE INCLUSIONS
    // CATEGORY + DESCRIPTION ONLY
    // ==================================

    const categoryLabels: Record<string, string> = {
      hotel: "Hotel",
      transport: "Transport",
      meals: "Meals",
      sightseeing: "Sightseeing",
      other: "Other Services",
    };

    const customerInclusions = quotationItems.filter(
      (item) => item.description?.trim()
    );

    if (customerInclusions.length > 0) {
      addPageIfNeeded(18);

      setBold(10);
      pdf.text("PACKAGE INCLUSIONS", left, y);

      y += 9;

      for (const item of customerInclusions) {
        const categoryKey = String(item.category || "")
          .trim()
          .toLowerCase();

        const category =
          categoryLabels[categoryKey] ||
          String(item.category || "Other");

        const description = `${category} - ${item.description}`;

        const lines = pdf.splitTextToSize(
          description,
          contentWidth - 8
        );

        const rowHeight = Math.max(7, lines.length * 6);

        addPageIfNeeded(rowHeight + 2);

        setRegular(9);

        pdf.setFillColor(20, 184, 166);
        pdf.circle(left + 1.5, y - 1.2, 1, "F");

        pdf.text(lines, left + 6, y);

        y += rowHeight + 2;
      }

      y += 5;
    }

    // ==================================
    // OTHER CUSTOMER SECTIONS
    // ==================================

    addSection("ITINERARY", quotation.itinerary);
    addSection("PACKAGE EXCLUSIONS", quotation.exclusions);
    addSection("TERMS & CONDITIONS", quotation.terms_conditions);

    // ==================================
    // FINAL PACKAGE PRICE ONLY
    // ==================================

    addPageIfNeeded(35);

    y += 5;

    pdf.setFillColor(15, 35, 65);

    pdf.roundedRect(
      left,
      y - 7,
      contentWidth,
      25,
      2,
      2,
      "F"
    );

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("NotoSans", "bold");
    pdf.setFontSize(11);

    pdf.text(
      "TOTAL PACKAGE PRICE",
      20,
      y + 8
    );

    pdf.setFontSize(15);

    pdf.text(
      formatINR(Number(quotation.total_amount)),
      right - 5,
      y + 8,
      { align: "right" }
    );

    y += 35;

    // ==================================
    // FOOTER ON EVERY PAGE
    // ==================================

    const pageCount = pdf.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      pdf.setPage(i);

      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.3);

      pdf.line(left, pageHeight - 19, right, pageHeight - 19);

      pdf.setFont("NotoSans", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);

      pdf.text(
        "Thank you for choosing Keshri Travels.",
        pageWidth / 2,
        footerY,
        { align: "center" }
      );

      pdf.text(
        `Page ${i} of ${pageCount}`,
        right,
        footerY,
        { align: "right" }
      );
    }

    // ==================================
    // DOWNLOAD PDF
    // ==================================

    pdf.save(`${quotation.quotation_number}.pdf`);

  } catch (pdfError) {
    console.error("PDF generation error:", pdfError);

    setError(
      pdfError instanceof Error
        ? pdfError.message
        : "PDF generate nahi ho paya."
    );
  }
};








const shareWhatsApp = (quotation: Quotation) => {
  const phone = quotation.customer_phone.replace(/\D/g, "");

  const normalizedPhone =
    phone.length === 10 ? `91${phone}` : phone;

  const message = [
    `Namaste ${quotation.customer_name},`,
    "",
    `Aapke ${quotation.destination} trip ka quotation ready hai.`,
    `Quotation No: ${quotation.quotation_number}`,
    `Travel dates: ${
      quotation.travel_start_date || "To be decided"
    } - ${
      quotation.travel_end_date || "To be decided"
    }`,
    "",
    `Final Package Price: ${money(Number(quotation.total_amount))}`,
    "",
    "Detailed quotation ke liye attached PDF dekhein.",
    "",
    "Thank you - Keshri Travels",
  ].join("\n");

  window.open(
    `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`,
    "_blank",
    "noopener,noreferrer"
  );

  if (quotation.status === "Draft") {
    updateStatus(quotation.id, "Sent");
  }
};


  const statusClass = (status: QuotationStatus) => {
    const styles: Record<QuotationStatus, string> = {
      Draft: "bg-slate-100 text-slate-700",
      Sent: "bg-blue-50 text-blue-700",
      Accepted: "bg-emerald-50 text-emerald-700",
      Rejected: "bg-rose-50 text-rose-700",
      Expired: "bg-amber-50 text-amber-700",
    };

    return styles[status];
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar />

      <main className="min-h-screen lg:ml-[270px]">
        <AdminHeader
          title="Smart Quotations"
          onRefresh={loadQuotations}
          refreshing={loading}
        />

        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-orange-600">
                SALES MANAGEMENT
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
                Quotation Builder
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Create professional travel packages and share them with customers.
              </p>
            </div>

            <button
              onClick={openNewQuotation}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600"
            >
              <Plus size={18} />
              Create Quotation
            </button>
          </div>

          {error && !modalOpen && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              {success}
              <button onClick={() => setSuccess("")}>
                <X size={16} />
              </button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "Total Quotations", value: stats.total, icon: FileText },
              { label: "Draft", value: stats.draft, icon: Pencil },
              { label: "Sent", value: stats.sent, icon: MessageCircle },
              { label: "Accepted", value: stats.accepted, icon: FileText },
              { label: "Accepted Value", value: money(stats.value), icon: Calculator },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      {stat.label}
                    </p>
                    <span className="rounded-xl bg-orange-50 p-2 text-orange-600">
                      <Icon size={18} />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-black text-slate-900">
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search customer, phone, destination or quotation..."
                  className={`${inputClass} pl-10`}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`${inputClass} md:w-48`}
              >
                <option value="All">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <button
                onClick={loadQuotations}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-bold text-slate-900">All Quotations</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {filteredQuotations.length} quotation(s) found
                </p>
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-sm text-slate-500">
                Loading quotations...
              </div>
            ) : filteredQuotations.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="mx-auto text-slate-300" size={36} />
                <h3 className="mt-3 font-bold text-slate-800">
                  No quotations found
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Create your first travel quotation to get started.
                </p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Quotation</th>
                        <th className="px-5 py-4">Customer</th>
                        <th className="px-5 py-4">Destination</th>
                        <th className="px-5 py-4">Package Price</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredQuotations.map((quotation) => (
                        <tr key={quotation.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-4">
                            <p className="font-bold text-slate-900">
                              {quotation.quotation_number}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {new Date(quotation.created_at).toLocaleDateString("en-IN")}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">
                              {quotation.customer_name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {quotation.customer_phone}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-medium text-slate-700">
                              {quotation.destination}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {quotation.duration || "Duration not set"}
                            </p>
                          </td>
                          <td className="px-5 py-4 font-bold text-slate-900">
                            {money(Number(quotation.total_amount))}
                          </td>
                          <td className="px-5 py-4">
                            <select
                              value={quotation.status}
                              onChange={(e) =>
                                updateStatus(
                                  quotation.id,
                                  e.target.value as QuotationStatus
                                )
                              }
                              className={`rounded-full border-0 px-3 py-1.5 text-xs font-bold outline-none ${statusClass(
                                quotation.status
                              )}`}
                            >
                              {STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                title="Download PDF"
                                onClick={() => downloadPDF(quotation)}
                                className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                              >
                                <Download size={17} />
                              </button>
                              <button
                                title="WhatsApp"
                                onClick={() => shareWhatsApp(quotation)}
                                className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                              >
                                <MessageCircle size={17} />
                              </button>
                              <button
                                title="Edit"
                                onClick={() => openEditQuotation(quotation)}
                                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                              >
                                <Pencil size={17} />
                              </button>
                              <button
                                title="Delete"
                                onClick={() => deleteQuotation(quotation)}
                                className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-3 p-4 lg:hidden">
                  {filteredQuotations.map((quotation) => (
                    <div
                      key={quotation.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-slate-900">
                            {quotation.quotation_number}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {quotation.customer_name} · {quotation.customer_phone}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClass(
                            quotation.status
                          )}`}
                        >
                          {quotation.status}
                        </span>
                      </div>
                      <div className="mt-4 flex items-end justify-between">
                        <div>
                          <p className="text-xs text-slate-500">Destination</p>
                          <p className="font-semibold text-slate-800">
                            {quotation.destination}
                          </p>
                        </div>
                        <p className="text-lg font-black text-slate-900">
                          {money(Number(quotation.total_amount))}
                        </p>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                        <button
                          onClick={() => downloadPDF(quotation)}
                          className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700"
                        >
                          <Download className="mr-1 inline" size={14} />
                          PDF
                        </button>
                        <button
                          onClick={() => shareWhatsApp(quotation)}
                          className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"
                        >
                          <MessageCircle className="mr-1 inline" size={14} />
                          WhatsApp
                        </button>
                        <button
                          onClick={() => openEditQuotation(quotation)}
                          className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
                        >
                          <Pencil className="mr-1 inline" size={14} />
                          Edit
                        </button>
                        <button
                          onClick={() => deleteQuotation(quotation)}
                          className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
                        >
                          <Trash2 className="mr-1 inline" size={14} />
                          Delete
                        </button>
                        <select
                          value={quotation.status}
                          onChange={(e) =>
                            updateStatus(
                              quotation.id,
                              e.target.value as QuotationStatus
                            )
                          }
                          className="rounded-lg border border-slate-200 px-2 py-2 text-xs"
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
          <div className="my-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between bg-blue-950 px-5 py-4 text-white sm:px-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-orange-300">
                  Keshri Travels
                </p>
                <h2 className="mt-1 text-lg font-black">
                  {editingId ? "Edit Quotation" : "Create New Quotation"}
                </h2>
              </div>
              <button
                onClick={() => {
                  setModalOpen(false);
                  resetForm();
                }}
                className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveQuotation}>
              <div className="max-h-[calc(100vh-150px)] space-y-7 overflow-y-auto p-5 sm:p-7">
                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {error}
                  </div>
                )}

                <section>
                  <h3 className="mb-4 flex items-center gap-2 font-black text-slate-900">
                    <span className="rounded-lg bg-orange-100 p-2 text-orange-600">
                      <FileText size={17} />
                    </span>
                    Customer & Trip Details
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className={labelClass}>Customer Name *</label>
                      <input
                        required
                        value={form.customer_name}
                        onChange={(e) => updateForm("customer_name", e.target.value)}
                        className={inputClass}
                        placeholder="Enter customer name"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Phone Number *</label>
                      <input
                        required
                        value={form.customer_phone}
                        onChange={(e) => updateForm("customer_phone", e.target.value)}
                        className={inputClass}
                        placeholder="10-digit mobile number"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Email</label>
                      <input
                        type="email"
                        value={form.customer_email}
                        onChange={(e) => updateForm("customer_email", e.target.value)}
                        className={inputClass}
                        placeholder="customer@email.com"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Destination *</label>
                      <input
                        required
                        value={form.destination}
                        onChange={(e) => updateForm("destination", e.target.value)}
                        className={inputClass}
                        placeholder="e.g. Kashmir"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Travel Start Date</label>
                      <input
                        type="date"
                        value={form.travel_start_date}
                        onChange={(e) => updateForm("travel_start_date", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Travel End Date</label>
                      <input
                        type="date"
                        value={form.travel_end_date}
                        min={form.travel_start_date || undefined}
                        onChange={(e) => updateForm("travel_end_date", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Adults</label>
                      <input
                        type="number"
                        min="1"
                        value={form.adults}
                        onChange={(e) => updateForm("adults", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Children</label>
                      <input
                        type="number"
                        min="0"
                        value={form.children}
                        onChange={(e) => updateForm("children", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Duration</label>
                      <input
                        value={form.duration}
                        onChange={(e) => updateForm("duration", e.target.value)}
                        className={inputClass}
                        placeholder="e.g. 5 Days / 4 Nights"
                      />
                    </div>
                  </div>
                </section>

                <section>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-black text-slate-900">
                        Package Expenses
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Add hotels, transport, meals and other costs.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setItems((previous) => [...previous, emptyItem()])}
                      className="inline-flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100"
                    >
                      <Plus size={15} />
                      Add Expense
                    </button>
                  </div>

                  <div className="space-y-3">
                    {items.map((item, index) => (
                      <div
                        key={index}
                        className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
                      >
                        <div className="sm:col-span-1 lg:col-span-2">
                          <label className={labelClass}>Category</label>
                          <select
                            value={item.category}
                            onChange={(e) => updateItem(index, "category", e.target.value)}
                            className={inputClass}
                          >
                            {CATEGORIES.map((category) => (
                              <option key={category}>{category}</option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-1 lg:col-span-4">
                          <label className={labelClass}>Description</label>
                          <input
                            value={item.description}
                            onChange={(e) => updateItem(index, "description", e.target.value)}
                            className={inputClass}
                            placeholder="Hotel name, cab details..."
                          />
                        </div>

                        <div className="lg:col-span-1">
                          <label className={labelClass}>Qty</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItem(index, "quantity", e.target.value)}
                            className={inputClass}
                          />
                        </div>

                        <div className="lg:col-span-2">
                          <label className={labelClass}>Unit Price</label>
                          <input
                            type="number"
                            min="0"
                            value={item.unit_price}
                            onChange={(e) => updateItem(index, "unit_price", e.target.value)}
                            className={inputClass}
                            placeholder="₹"
                          />
                        </div>

                        <div className="lg:col-span-2">
                          <label className={labelClass}>Total</label>
                          <div className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-black text-slate-800">
                            {money(item.quantity * item.unit_price)}
                          </div>
                        </div>

                        <div className="flex justify-end lg:col-span-1">
                          <button
                            type="button"
                            disabled={items.length === 1}
                            onClick={() =>
                              setItems((previous) =>
                                previous.filter((_, itemIndex) => itemIndex !== index)
                              )
                            }
                            className="rounded-lg p-3 text-rose-500 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-30"
                            title="Remove expense"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="grid gap-5 lg:grid-cols-2">
                  <div className="space-y-4">
                    <h3 className="font-black text-slate-900">
                      Itinerary & Package Information
                    </h3>

                    <div>
                      <label className={labelClass}>Day-wise Itinerary</label>
                      <textarea
                        rows={4}
                        value={form.itinerary}
                        onChange={(e) => updateForm("itinerary", e.target.value)}
                        className={inputClass}
                        placeholder={"Day 1: Arrival and hotel check-in\nDay 2: Local sightseeing"}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Inclusions</label>
                      <textarea
                        rows={3}
                        value={form.inclusions}
                        onChange={(e) => updateForm("inclusions", e.target.value)}
                        className={inputClass}
                        placeholder="Hotel, breakfast, transfers..."
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Exclusions</label>
                      <textarea
                        rows={3}
                        value={form.exclusions}
                        onChange={(e) => updateForm("exclusions", e.target.value)}
                        className={inputClass}
                        placeholder="Personal expenses, entry tickets..."
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Terms & Conditions</label>
                      <textarea
                        rows={3}
                        value={form.terms_conditions}
                        onChange={(e) => updateForm("terms_conditions", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-4 font-black text-slate-900">
                      Price & Profit Calculator
                    </h3>

                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500">
                          Total expense cost
                        </span>
                        <strong className="text-slate-900">{money(subtotal)}</strong>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>Profit Type</label>
                          <select
                            value={form.profit_type}
                            onChange={(e) =>
                              updateForm(
                                "profit_type",
                                e.target.value as "percentage" | "fixed"
                              )
                            }
                            className={inputClass}
                          >
                            <option value="percentage">Percentage (%)</option>
                            <option value="fixed">Fixed Amount (₹)</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>
                            {form.profit_type === "percentage"
                              ? "Profit Margin (%)"
                              : "Profit Amount (₹)"}
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={form.profit_value}
                            onChange={(e) => updateForm("profit_value", e.target.value)}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className="flex justify-between border-t border-slate-200 pt-4">
                        <span className="text-sm text-slate-500">
                          Agency profit
                        </span>
                        <strong className="text-emerald-600">
                          {money(profitAmount)}
                        </strong>
                      </div>

                      <div className="rounded-xl bg-blue-950 p-5 text-white">
                        <p className="text-xs font-bold uppercase tracking-widest text-blue-200">
                          Final Package Price
                        </p>
                        <p className="mt-2 text-3xl font-black">
                          {money(totalAmount)}
                        </p>
                        <p className="mt-2 text-xs text-blue-200">
                          Expense + agency profit
                        </p>
                      </div>

                      <p className="text-xs leading-5 text-slate-500">
                        Profit is added on top of the expense subtotal. Confirm
                        taxes, supplier charges and any applicable fees before
                        sending the quotation.
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-slate-200 bg-white p-4 sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    resetForm();
                  }}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId ? "Update Quotation" : "Save Quotation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
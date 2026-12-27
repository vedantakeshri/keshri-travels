
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ImagePlus,
  Package,
  MapPin,
  Clock,
  IndianRupee,
  Eye,
  EyeOff,
  Loader2,
  X,
  Save,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import AdminSidebar from "@/app/components/admin/AdminSidebar";
import AdminHeader from "@/app/components/admin/AdminHeader";
import { supabase } from "../../lib/supabase";

type PriceType = "fixed" | "starting_from" | "quote";

type TourPackage = {
  id: string;
  title: string;
  slug: string;
  destination: string;
  description: string;
  duration: string;
  price_type: PriceType;
  price: number;
  image_url: string | null;
  itinerary: string[];
  inclusions: string[];
  exclusions: string[];
  is_published: boolean;
  created_at: string;
};

type PackageForm = {
  title: string;
  destination: string;
  description: string;
  duration: string;
  price_type: PriceType;
  price: string;
  image_url: string;
  itinerary: string[];
  inclusions: string[];
  exclusions: string[];
  is_published: boolean;
};

const emptyForm: PackageForm = {
  title: "",
  destination: "",
  description: "",
  duration: "",
  price_type: "fixed",
  price: "0",
  image_url: "",
  itinerary: [""],
  inclusions: [""],
  exclusions: [""],
  is_published: false,
};

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

function cleanList(items: string[]) {
  return items.map((item) => item.trim()).filter(Boolean);
}

export default function PackagesAdminPage() {
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PackageForm>(emptyForm);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadPackages = useCallback(async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("tour_packages")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setPackages((data || []) as TourPackage[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadPackages();
  }, [loadPackages]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setSelectedImage(null);
    setPreview("");
    setError("");
    setModalOpen(true);
  }

  function openEdit(item: TourPackage) {
    setEditingId(item.id);

    setForm({
      title: item.title,
      destination: item.destination,
      description: item.description || "",
      duration: item.duration || "",
      price_type: item.price_type,
      price: String(item.price || 0),
      image_url: item.image_url || "",
      itinerary: item.itinerary?.length ? item.itinerary : [""],
      inclusions: item.inclusions?.length ? item.inclusions : [""],
      exclusions: item.exclusions?.length ? item.exclusions : [""],
      is_published: item.is_published,
    });

    setSelectedImage(null);
    setPreview(item.image_url || "");
    setError("");
    setModalOpen(true);
  }

  function updateList(
    key: "itinerary" | "inclusions" | "exclusions",
    index: number,
    value: string
  ) {
    setForm((previous) => {
      const next = [...previous[key]];
      next[index] = value;
      return { ...previous, [key]: next };
    });
  }

  function addListItem(key: "itinerary" | "inclusions" | "exclusions") {
    setForm((previous) => ({
      ...previous,
      [key]: [...previous[key], ""],
    }));
  }

  function removeListItem(
    key: "itinerary" | "inclusions" | "exclusions",
    index: number
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: previous[key].filter((_, i) => i !== index),
    }));
  }

  function chooseImage(file?: File) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      return;
    }

    setSelectedImage(file);
    setPreview(URL.createObjectURL(file));
    setError("");
  }

  async function uploadImage(): Promise<string | null> {
    if (!selectedImage) {
      return form.image_url || null;
    }

    const extension = selectedImage.name.split(".").pop() || "jpg";
    const fileName = `${crypto.randomUUID()}.${extension}`;
    const filePath = `packages/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("tour-packages")
      .upload(filePath, selectedImage, {
        cacheControl: "3600",
        upsert: false,
        contentType: selectedImage.type,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from("tour-packages")
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (!form.title.trim() || !form.destination.trim()) {
        throw new Error("Package title and destination are required.");
      }

      const price = Number(form.price);

      if (form.price_type !== "quote" && (!Number.isFinite(price) || price < 0)) {
        throw new Error("Please enter a valid package price.");
      }

      const imageUrl = await uploadImage();

      const payload = {
        title: form.title.trim(),
        slug: makeSlug(form.title),
        destination: form.destination.trim(),
        description: form.description.trim(),
        duration: form.duration.trim(),
        price_type: form.price_type,
        price: form.price_type === "quote" ? 0 : price,
        image_url: imageUrl,
        itinerary: cleanList(form.itinerary),
        inclusions: cleanList(form.inclusions),
        exclusions: cleanList(form.exclusions),
        is_published: form.is_published,
      };

      let result;

      if (editingId) {
        result = await supabase
          .from("tour_packages")
          .update(payload)
          .eq("id", editingId);
      } else {
        result = await supabase
          .from("tour_packages")
          .insert(payload);
      }

      if (result.error) {
        if (result.error.code === "23505") {
          throw new Error(
            "Package URL already exists. Please use a different title."
          );
        }

        throw result.error;
      }

      setModalOpen(false);
      setNotice(editingId ? "Package updated successfully." : "Package created successfully.");
      await loadPackages();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(item: TourPackage) {
    setError("");
    setNotice("");

    const { error } = await supabase
      .from("tour_packages")
      .update({ is_published: !item.is_published })
      .eq("id", item.id);

    if (error) {
      setError(error.message);
      return;
    }

    setNotice(item.is_published ? "Package unpublished." : "Package published.");
    await loadPackages();
  }

  async function deletePackage(item: TourPackage) {
    const confirmed = window.confirm(
      `Delete "${item.title}" permanently?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    const { error } = await supabase
      .from("tour_packages")
      .delete()
      .eq("id", item.id);

    if (error) {
      setError(error.message);
      return;
    }

    setNotice("Package deleted.");
    await loadPackages();
  }

  const filtered = packages.filter((item) => {
    const value = search.toLowerCase();

    return (
      item.title.toLowerCase().includes(value) ||
      item.destination.toLowerCase().includes(value)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar />

      <main className="min-h-screen lg:ml-[270px]">
        <AdminHeader  
                  title="  Customer Directory"
         />

        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Package size={16} />
                Admin / Tour Packages
              </div>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
                Tour Package Management
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Manage destinations, itineraries, prices and website visibility.
              </p>
            </div>

            <button
              onClick={openCreate}
              className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-orange-600"
            >
              <Plus size={18} />
              Create Package
            </button>
          </div>

          {notice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              <CheckCircle2 size={18} />
              {notice}
            </div>
          )}

          {error && !modalOpen && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard title="Total Packages" value={packages.length} icon={<Package />} />
            <StatCard
              title="Published"
              value={packages.filter((p) => p.is_published).length}
              icon={<Eye />}
            />
            <StatCard
              title="Drafts"
              value={packages.filter((p) => !p.is_published).length}
              icon={<EyeOff />}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-3 text-slate-400" size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search packages or destinations..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-slate-500">
              <Loader2 className="animate-spin" />
              Loading packages...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
              <Package className="mx-auto text-slate-300" size={44} />
              <h3 className="mt-4 font-semibold text-slate-800">No packages found</h3>
              <p className="mt-1 text-sm text-slate-500">
                Create your first tour package to get started.
              </p>
              <button
                onClick={openCreate}
                className="mt-5 rounded-xl bg-orange-500 px-5 py-2.5 font-semibold text-white hover:bg-orange-600"
              >
                Create Package
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative h-48 bg-slate-100">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-300">
                        <ImagePlus size={48} />
                      </div>
                    )}

                    <span
                      className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
                        item.is_published
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {item.is_published ? "Published" : "Draft"}
                    </span>
                  </div>

                  <div className="space-y-4 p-5">
                    <div>
                      <h2 className="line-clamp-1 text-lg font-bold text-blue-950">
                        {item.title}
                      </h2>

                      <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin size={15} />
                          {item.destination}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={15} />
                          {item.duration || "Duration not set"}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Package Price
                      </p>

                      <p className="mt-1 text-xl font-bold text-blue-950">
                        {item.price_type === "quote"
                          ? "Get Quote"
                          : item.price_type === "starting_from"
                          ? `${formatPrice(item.price)} onwards`
                          : formatPrice(item.price)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      <button
                        onClick={() => openEdit(item)}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        onClick={() => togglePublish(item)}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium ${
                          item.is_published
                            ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {item.is_published ? <EyeOff size={15} /> : <Eye size={15} />}
                        {item.is_published ? "Unpublish" : "Publish"}
                      </button>

                      <button
                        onClick={() => deletePackage(item)}
                        className="ml-auto flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-blue-950/60 p-3 backdrop-blur-sm sm:p-6">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
              <div>
                <h2 className="text-xl font-bold text-blue-950">
                  {editingId ? "Edit Tour Package" : "Create Tour Package"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add package details and publish it to your website.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6 p-5 sm:p-7">
              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Package Title *">
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Magical Kashmir Tour"
                    className={inputClass}
                  />
                </Field>

                <Field label="Destination *">
                  <input
                    required
                    value={form.destination}
                    onChange={(e) => setForm({ ...form, destination: e.target.value })}
                    placeholder="Srinagar, Gulmarg, Pahalgam"
                    className={inputClass}
                  />
                </Field>

                <Field label="Duration">
                  <input
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    placeholder="5 Nights / 6 Days"
                    className={inputClass}
                  />
                </Field>

                <Field label="Pricing Type">
                  <select
                    value={form.price_type}
                    onChange={(e) =>
                      setForm({ ...form, price_type: e.target.value as PriceType })
                    }
                    className={inputClass}
                  >
                    <option value="fixed">Fixed Price</option>
                    <option value="starting_from">Starting From</option>
                    <option value="quote">Get Quote</option>
                  </select>
                </Field>

                {form.price_type !== "quote" && (
                  <Field label="Package Price (₹)">
                    <div className="relative">
                      <IndianRupee
                        size={17}
                        className="absolute left-3 top-3 text-slate-400"
                      />
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                  </Field>
                )}

                <Field label="Package Image">
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-3 hover:border-orange-400">
                    <ImagePlus className="text-orange-500" />
                    <span className="text-sm text-slate-600">
                      {selectedImage ? selectedImage.name : "Upload destination image"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => chooseImage(e.target.files?.[0])}
                    />
                  </label>
                </Field>
              </div>

              {preview && (
                <div className="relative h-48 overflow-hidden rounded-xl border border-slate-200">
                  <img src={preview} alt="Package preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImage(null);
                      setPreview("");
                      setForm({ ...form, image_url: "" });
                    }}
                    className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}

              <Field label="Package Description">
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the tour, experience and highlights..."
                  className={inputClass}
                />
              </Field>

              <ListEditor
                title="Day-wise Itinerary"
                hint="Example: Day 1 - Arrival and hotel check-in"
                values={form.itinerary}
                onChange={(i, v) => updateList("itinerary", i, v)}
                onAdd={() => addListItem("itinerary")}
                onRemove={(i) => removeListItem("itinerary", i)}
              />

              <ListEditor
                title="Package Inclusions"
                hint="Example: Hotel accommodation with breakfast"
                values={form.inclusions}
                onChange={(i, v) => updateList("inclusions", i, v)}
                onAdd={() => addListItem("inclusions")}
                onRemove={(i) => removeListItem("inclusions", i)}
              />

              <ListEditor
                title="Package Exclusions"
                hint="Example: Airfare and personal expenses"
                values={form.exclusions}
                onChange={(i, v) => updateList("exclusions", i, v)}
                onAdd={() => addListItem("exclusions")}
                onRemove={(i) => removeListItem("exclusions", i)}
              />

              <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) =>
                    setForm({ ...form, is_published: e.target.checked })
                  }
                  className="h-5 w-5 accent-orange-500"
                />
                <div>
                  <p className="font-semibold text-blue-950">Publish package</p>
                  <p className="text-sm text-slate-500">
                    Published packages will appear on the public website.
                  </p>
                </div>
              </label>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  {saving ? "Saving..." : editingId ? "Update Package" : "Save Package"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-bold text-blue-950">{value}</p>
      </div>
      <div className="rounded-xl bg-orange-50 p-3 text-orange-500">{icon}</div>
    </div>
  );
}

function ListEditor({
  title,
  hint,
  values,
  onChange,
  onAdd,
  onRemove,
}: {
  title: string;
  hint: string;
  values: string[];
  onChange: (index: number, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-blue-950">{title}</h3>
        <button
          type="button"
          onClick={onAdd}
          className="flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:text-orange-700"
        >
          <Plus size={16} />
          Add item
        </button>
      </div>

      {values.map((value, index) => (
        <div key={index} className="flex gap-2">
          <input
            value={value}
            onChange={(e) => onChange(index, e.target.value)}
            placeholder={hint}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="shrink-0 rounded-xl border border-slate-200 p-3 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <X size={17} />
          </button>
        </div>
      ))}
    </div>
  );
}

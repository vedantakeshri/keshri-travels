
"use client";

import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import {
  Building2,
  Palette,
  Ticket,
  Wallet,
  Bell,
  Shield,
  Save,
  Upload,
  RefreshCw,
  CheckCircle2,
  Mail,
  IndianRupee,
  MessageCircle,
  Eye,
  EyeOff,
  LogOut,
  Settings as SettingsIcon,
  Image as ImageIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import AdminSidebar from "@/app/components/admin/AdminSidebar";

type Settings = {
  businessName: string;
  tagline: string;
  email: string;
  phone: string;
  alternatePhone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  website: string;
  logo: string;
  primaryColor: string;
  currency: string;
  timezone: string;
  dateFormat: string;
  defaultBookingStatus: string;
  defaultPaymentStatus: string;
  upiId: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ifsc: string;
  whatsappNotifications: boolean;
  followUpReminders: boolean;
  paymentReminders: boolean;
  bookingNotifications: boolean;
};

const defaultSettings: Settings = {
  businessName: "Keshri Travels",
  tagline: "Your Trusted Travel Partner",
  email: "",
  phone: "",
  alternatePhone: "",
  address: "Danapur Cantt",
  city: "Patna",
  state: "Bihar",
  pincode: "",
  website: "",
  logo: "",
  primaryColor: "#EA580C",
  currency: "INR",
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  defaultBookingStatus: "Pending",
  defaultPaymentStatus: "Pending",
  upiId: "",
  bankName: "",
  accountHolder: "",
  accountNumber: "",
  ifsc: "",
  whatsappNotifications: true,
  followUpReminders: true,
  paymentReminders: true,
  bookingNotifications: true,
};

const tabs = [
  { id: "business", label: "Business Profile", icon: Building2 },
  { id: "branding", label: "Branding", icon: Palette },
  { id: "booking", label: "Booking Preferences", icon: Ticket },
  { id: "payments", label: "Payment Settings", icon: Wallet },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "account", label: "Account & Security", icon: Shield },
];

type DatabaseSettings = {
  business_name: string;
  tagline: string | null;
  email: string;
  phone: string;
  alternate_phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  website: string;
  logo_url: string;
  primary_color: string;
  currency: string;
  timezone: string;
  date_format: string;
  default_booking_status: string;
  default_payment_status: string;
  whatsapp_notifications: boolean;
  follow_up_reminders: boolean;
  payment_reminders: boolean;
  booking_notifications: boolean;
};

export default function SettingsPage() {
  const router = useRouter();

  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [activeTab, setActiveTab] = useState("business");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saved, setSaved] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  const [logoPreview, setLogoPreview] = useState("");

  // Apply brand color to the current page.
  const applyBrandColor = (color: string) => {
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty(
        "--brand-primary",
        color
      );
    }
  };

  // Load settings from Supabase.
  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/admin/login");
          return;
        }

        if (!mounted) return;

        setUserEmail(user.email || "");
        setUserId(user.id);

        const { data, error } = await supabase
          .from("business_settings")
          .select("*")
          .eq("id", 1)
          .maybeSingle();

        if (error) {
          console.error("Settings loading error:", error);
          alert("Unable to load business settings: " + error.message);
          return;
        }

        if (data && mounted) {
          const db = data as DatabaseSettings;

          const loadedSettings: Settings = {
            ...defaultSettings,
            businessName: db.business_name || defaultSettings.businessName,
            tagline: db.tagline || "",
            email: db.email || "",
            phone: db.phone || "",
            alternatePhone: db.alternate_phone || "",
            address: db.address || "",
            city: db.city || "",
            state: db.state || "",
            pincode: db.pincode || "",
            website: db.website || "",
            logo: db.logo_url || "",
            primaryColor: db.primary_color || defaultSettings.primaryColor,
            currency: db.currency || defaultSettings.currency,
            timezone: db.timezone || defaultSettings.timezone,
            dateFormat: db.date_format || defaultSettings.dateFormat,
            defaultBookingStatus:
              db.default_booking_status || defaultSettings.defaultBookingStatus,
            defaultPaymentStatus:
              db.default_payment_status || defaultSettings.defaultPaymentStatus,
            whatsappNotifications: db.whatsapp_notifications ?? true,
            followUpReminders: db.follow_up_reminders ?? true,
            paymentReminders: db.payment_reminders ?? true,
            bookingNotifications: db.booking_notifications ?? true,
          };

          setSettings(loadedSettings);
          setLogoPreview(loadedSettings.logo);
          applyBrandColor(loadedSettings.primaryColor);
        }
      } catch (error) {
        console.error("Settings initialization error:", error);
        alert("Something went wrong while loading settings.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        router.replace("/admin/login");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const updateSetting = <K extends keyof Settings>(
    key: K,
    value: Settings[K]
  ) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSaved(false);

    if (key === "primaryColor" && typeof value === "string") {
      applyBrandColor(value);
    }
  };

  // Save settings to Supabase.
  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!settings.businessName.trim()) {
      alert("Business name is required.");
      return;
    }

    setSaving(true);
    setSaved(false);

    try {
      const databasePayload = {
        id: 1,
        business_name: settings.businessName.trim(),
        tagline: settings.tagline,
        email: settings.email,
        phone: settings.phone,
        alternate_phone: settings.alternatePhone,
        address: settings.address,
        city: settings.city,
        state: settings.state,
        pincode: settings.pincode,
        website: settings.website,
        logo_url: settings.logo,
        primary_color: settings.primaryColor,
        currency: settings.currency,
        timezone: settings.timezone,
        date_format: settings.dateFormat,
        default_booking_status: settings.defaultBookingStatus,
        default_payment_status: settings.defaultPaymentStatus,
        whatsapp_notifications: settings.whatsappNotifications,
        follow_up_reminders: settings.followUpReminders,
        payment_reminders: settings.paymentReminders,
        booking_notifications: settings.bookingNotifications,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("business_settings")
        .upsert(databasePayload, { onConflict: "id" });

      if (error) {
        throw error;
      }

      applyBrandColor(settings.primaryColor);

      // Notify components such as AdminSidebar.
      window.dispatchEvent(
        new Event("business-settings-updated")
      );

      setSaved(true);

      alert("Business settings saved successfully!");
    } catch (error: unknown) {
      console.error("Settings save error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Unknown error occurred.";

      alert("Unable to save settings: " + message);
    } finally {
      setSaving(false);
    }
  };

  // Upload logo to Supabase Storage.
  const handleLogoUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      alert("Please select an image smaller than 1 MB.");
      event.target.value = "";
      return;
    }

    setUploadingLogo(true);

    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `business-logo-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("business-logos")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from("business-logos")
        .getPublicUrl(filePath);

      const publicUrl = data.publicUrl;

      setLogoPreview(publicUrl);
      updateSetting("logo", publicUrl);

      alert("Logo uploaded successfully. Click Save Settings to save it to your business profile.");
    } catch (error: unknown) {
      console.error("Logo upload error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Unknown upload error.";

      alert("Logo upload failed: " + message);
    } finally {
      setUploadingLogo(false);
      event.target.value = "";
    }
  };

  // Reset database settings.
  const resetSettings = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to reset business settings to default?"
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const payload = {
        id: 1,
        business_name: defaultSettings.businessName,
        tagline: defaultSettings.tagline,
        email: defaultSettings.email,
        phone: defaultSettings.phone,
        alternate_phone: defaultSettings.alternatePhone,
        address: defaultSettings.address,
        city: defaultSettings.city,
        state: defaultSettings.state,
        pincode: defaultSettings.pincode,
        website: defaultSettings.website,
        logo_url: defaultSettings.logo,
        primary_color: defaultSettings.primaryColor,
        currency: defaultSettings.currency,
        timezone: defaultSettings.timezone,
        date_format: defaultSettings.dateFormat,
        default_booking_status: defaultSettings.defaultBookingStatus,
        default_payment_status: defaultSettings.defaultPaymentStatus,
        whatsapp_notifications: defaultSettings.whatsappNotifications,
        follow_up_reminders: defaultSettings.followUpReminders,
        payment_reminders: defaultSettings.paymentReminders,
        booking_notifications: defaultSettings.bookingNotifications,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("business_settings")
        .upsert(payload, { onConflict: "id" });

      if (error) throw error;

      setSettings(defaultSettings);
      setLogoPreview("");
      applyBrandColor(defaultSettings.primaryColor);
      setSaved(true);

      window.dispatchEvent(
        new Event("business-settings-updated")
      );

      alert("Business settings reset successfully.");
    } catch (error: unknown) {
      console.error("Reset error:", error);
      alert("Unable to reset settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    const confirmed = window.confirm("Are you sure you want to logout?");
    if (!confirmed) return;

    await supabase.auth.signOut();
    router.replace("/admin/login");
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  const sectionClass =
    "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7";

  const renderBusiness = () => (
    <div className="space-y-6">
      <div className={sectionClass}>
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-900">
            Business Information
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage your travel agency's basic information.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Business Name *</label>
            <input
              className={inputClass}
              value={settings.businessName}
              onChange={(e) => updateSetting("businessName", e.target.value)}
              required
            />
          </div>

          <div>
            <label className={labelClass}>Business Tagline</label>
            <input
              className={inputClass}
              value={settings.tagline}
              onChange={(e) => updateSetting("tagline", e.target.value)}
              placeholder="Your Trusted Travel Partner"
            />
          </div>

          <div>
            <label className={labelClass}>Business Email</label>
            <input
              type="email"
              className={inputClass}
              value={settings.email}
              onChange={(e) => updateSetting("email", e.target.value)}
              placeholder="business@example.com"
            />
          </div>

          <div>
            <label className={labelClass}>Primary Phone</label>
            <input
              type="tel"
              className={inputClass}
              value={settings.phone}
              onChange={(e) => updateSetting("phone", e.target.value)}
              placeholder="+91 9876543210"
            />
          </div>

          <div>
            <label className={labelClass}>Alternate Phone</label>
            <input
              type="tel"
              className={inputClass}
              value={settings.alternatePhone}
              onChange={(e) => updateSetting("alternatePhone", e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass}>Website</label>
            <input
              type="url"
              className={inputClass}
              value={settings.website}
              onChange={(e) => updateSetting("website", e.target.value)}
              placeholder="https://example.com"
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Business Address</label>
            <textarea
              className={inputClass}
              rows={3}
              value={settings.address}
              onChange={(e) => updateSetting("address", e.target.value)}
              placeholder="Enter complete business address"
            />
          </div>

          <div>
            <label className={labelClass}>City</label>
            <input
              className={inputClass}
              value={settings.city}
              onChange={(e) => updateSetting("city", e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass}>State</label>
            <input
              className={inputClass}
              value={settings.state}
              onChange={(e) => updateSetting("state", e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass}>PIN Code</label>
            <input
              className={inputClass}
              value={settings.pincode}
              onChange={(e) => updateSetting("pincode", e.target.value)}
              maxLength={6}
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderBranding = () => (
    <div className="space-y-6">
      <div className={sectionClass}>
        <h2 className="text-lg font-bold text-slate-900">
          Brand Identity
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Customize how your business appears in the CRM.
        </p>

        <div className="mt-7">
          <label className={labelClass}>Business Logo</label>

          <div className="flex flex-wrap items-center gap-5">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Business logo preview"
                  className="h-full w-full object-contain"
                />
              ) : (
                <ImageIcon className="h-9 w-9 text-slate-300" />
              )}
            </div>

            <div>
              <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white ${
                uploadingLogo
                  ? "cursor-not-allowed bg-orange-400"
                  : "bg-orange-600 hover:bg-orange-700"
              }`}>
                {uploadingLogo ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Upload size={17} />
                )}
                {uploadingLogo ? "Uploading..." : "Upload Logo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleLogoUpload}
                  disabled={uploadingLogo}
                />
              </label>

              <p className="mt-2 text-xs text-slate-500">
                PNG, JPG or WebP. Maximum size 1 MB.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <label className={labelClass}>Primary Brand Color</label>

          <div className="flex flex-wrap items-center gap-4">
            <input
              type="color"
              value={settings.primaryColor}
              onChange={(e) => updateSetting("primaryColor", e.target.value)}
              className="h-12 w-16 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
            />

            <input
              className={`${inputClass} max-w-xs`}
              value={settings.primaryColor}
              onChange={(e) => updateSetting("primaryColor", e.target.value)}
            />
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 p-5">
            <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
              Brand Preview
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: settings.primaryColor }}
              >
                <Building2 size={24} />
              </div>

              <div>
                <p className="font-bold text-slate-900">
                  {settings.businessName || "Your Business"}
                </p>
                <p className="text-sm text-slate-500">
                  {settings.tagline || "Your tagline"}
                </p>
              </div>

              <div className="ml-auto">
                <span
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-white"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  Preview Button
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderBooking = () => (
    <div className={sectionClass}>
      <h2 className="text-lg font-bold text-slate-900">
        Booking Preferences
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Configure default values for new bookings.
      </p>

      <div className="mt-7 grid gap-6 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Default Booking Status</label>
          <select
            className={inputClass}
            value={settings.defaultBookingStatus}
            onChange={(e) => updateSetting("defaultBookingStatus", e.target.value)}
          >
            <option value="Pending">Pending</option>
            <option value="Booked">Booked</option>
          </select>
          <p className="mt-2 text-xs text-slate-400">
            This is a preference only; existing booking forms are not
            automatically changed by this setting.
          </p>
        </div>

        <div>
          <label className={labelClass}>Default Payment Status</label>
          <select
            className={inputClass}
            value={settings.defaultPaymentStatus}
            onChange={(e) => updateSetting("defaultPaymentStatus", e.target.value)}
          >
            <option value="Pending">Pending</option>
            <option value="Partial">Partial</option>
            <option value="Paid">Paid</option>
          </select>
          <p className="mt-2 text-xs text-slate-400">
            Preference for future form integration.
          </p>
        </div>

        <div>
          <label className={labelClass}>Currency</label>
          <select
            className={inputClass}
            value={settings.currency}
            onChange={(e) => updateSetting("currency", e.target.value)}
          >
            <option value="INR">INR - Indian Rupee (₹)</option>
            <option value="USD">USD - US Dollar ($)</option>
            <option value="EUR">EUR - Euro (€)</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Date Format</label>
          <select
            className={inputClass}
            value={settings.dateFormat}
            onChange={(e) => updateSetting("dateFormat", e.target.value)}
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Timezone</label>
          <select
            className={inputClass}
            value={settings.timezone}
            onChange={(e) => updateSetting("timezone", e.target.value)}
          >
            <option value="Asia/Kolkata">India Standard Time (IST)</option>
            <option value="UTC">UTC</option>
            <option value="Asia/Dubai">Dubai</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderPayments = () => (
    <div className={sectionClass}>
      <h2 className="text-lg font-bold text-slate-900">
        Payment Information
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Payment details are shown here for future secure integration.
      </p>

      <div className="mt-7 space-y-5">
        <div>
          <label className={labelClass}>UPI ID</label>
          <input
            className={inputClass}
            value={settings.upiId}
            onChange={(e) => updateSetting("upiId", e.target.value)}
            placeholder="business@upi"
          />
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-5 font-bold text-slate-800">
            Bank Account Details
          </h3>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Bank Name</label>
              <input
                className={inputClass}
                value={settings.bankName}
                onChange={(e) => updateSetting("bankName", e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Account Holder Name</label>
              <input
                className={inputClass}
                value={settings.accountHolder}
                onChange={(e) => updateSetting("accountHolder", e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Account Number</label>
              <div className="relative">
                <input
                  type={showAccountNumber ? "text" : "password"}
                  className={`${inputClass} pr-12`}
                  value={settings.accountNumber}
                  onChange={(e) => updateSetting("accountNumber", e.target.value)}
                />

                <button
                  type="button"
                  onClick={() => setShowAccountNumber(!showAccountNumber)}
                  className="absolute right-4 top-3.5 text-slate-400"
                >
                  {showAccountNumber ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>IFSC Code</label>
              <input
                className={inputClass}
                value={settings.ifsc}
                onChange={(e) => updateSetting("ifsc", e.target.value.toUpperCase())}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Security note:</strong> These payment fields are currently
          temporary form values only. They are not saved. A separate secure
          payment-settings table and access policy are needed before storing
          bank account information.
        </div>
      </div>
    </div>
  );

  const renderNotifications = () => {
    const notificationOptions = [
      {
        key: "whatsappNotifications" as const,
        title: "WhatsApp Notifications",
        description: "Enable WhatsApp-related notification preferences.",
        icon: MessageCircle,
      },
      {
        key: "followUpReminders" as const,
        title: "Follow-up Reminders",
        description: "Keep track of enquiries requiring follow-up.",
        icon: Bell,
      },
      {
        key: "paymentReminders" as const,
        title: "Payment Reminders",
        description: "Track customers with outstanding balances.",
        icon: IndianRupee,
      },
      {
        key: "bookingNotifications" as const,
        title: "Booking Notifications",
        description: "Keep booking-related notifications enabled.",
        icon: Ticket,
      },
    ];

    return (
      <div className={sectionClass}>
        <h2 className="text-lg font-bold text-slate-900">
          Notification Preferences
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose which notification preferences you want enabled.
        </p>

        <div className="mt-7 divide-y divide-slate-100">
          {notificationOptions.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 py-5"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <Icon size={21} />
                  </div>

                  <div>
                    <p className="font-semibold text-slate-800">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateSetting(item.key, !settings[item.key])}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                    settings[item.key] ? "bg-orange-600" : "bg-slate-300"
                  }`}
                  aria-label={`Toggle ${item.title}`}
                  aria-pressed={settings[item.key]}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                      settings[item.key] ? "left-6" : "left-1"
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
          These are saved notification preferences. Actual automated WhatsApp
          messages and push notifications require separate integration.
        </div>
      </div>
    );
  };

  const renderAccount = () => (
    <div className="space-y-6">
      <div className={sectionClass}>
        <h2 className="text-lg font-bold text-slate-900">
          Admin Account
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Information about the currently authenticated account.
        </p>

        <div className="mt-7 space-y-5">
          <div>
            <label className={labelClass}>Login Email</label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <Mail size={18} className="text-slate-400" />
              <span className="text-sm text-slate-700">{userEmail}</span>
            </div>
          </div>

          <div>
            <label className={labelClass}>User ID</label>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
              {userId}
            </div>
          </div>

          <div className="rounded-xl border border-green-100 bg-green-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
              <CheckCircle2 size={18} />
              Supabase Authentication
            </div>
            <p className="mt-1 text-xs text-green-700">
              Your current session is authenticated.
            </p>
          </div>
        </div>
      </div>

      <div className={`${sectionClass} border-red-100`}>
        <h3 className="font-bold text-slate-900">Sign Out</h3>
        <p className="mt-1 text-sm text-slate-500">
          Sign out of your Keshri Travels admin account.
        </p>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
        >
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-100 border-t-orange-600" />
          <p className="mt-4 text-sm text-slate-500">
            Loading settings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FC]">
      <AdminSidebar />

      <main className="min-h-screen lg:ml-64">
        <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <SettingsIcon size={21} />
              </div>

              <div>
                <h1 className="text-lg font-bold text-slate-900">
                  Settings
                </h1>
                <p className="text-xs text-slate-500">
                  Manage your business and CRM preferences
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetSettings}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={15} />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>


        <div className="mx-auto max-w-7xl p-5 sm:p-8">
          <div className="mb-7 overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-orange-950 p-6 text-white sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-300">
                  Administration
                </p>
                <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                  Manage your business settings
                </h2>
                <p className="mt-2 max-w-xl text-sm text-slate-300">
                  Configure your agency profile, branding, payment
                  preferences and account settings in one place.
                </p>
              </div>

              <div className="hidden h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-white/10 sm:flex">
                <Building2 size={38} className="text-orange-300" />
              </div>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
              <aside className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <p className="px-3 pb-3 pt-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Settings Menu
                </p>

                <div className="space-y-1">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                          active
                            ? "bg-orange-50 text-orange-700"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Icon size={18} />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </aside>

              <div className="min-w-0 space-y-6">
                {activeTab === "business" && renderBusiness()}
                {activeTab === "branding" && renderBranding()}
                {activeTab === "booking" && renderBooking()}
                {activeTab === "payments" && renderPayments()}
                {activeTab === "notifications" && renderNotifications()}
                {activeTab === "account" && renderAccount()}

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:px-6">
                  <div>
                    {saved ? (
                      <p className="flex items-center gap-2 text-sm font-semibold text-green-700">
                        <CheckCircle2 size={17} />
                        Settings saved to Supabase
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Save your changes before leaving this page.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={saving || uploadingLogo}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Save size={17} />
                    {saving ? "Saving..." : "Save Settings"}
                  </button>
                </div>
              </div>
            </div>
          </form>

          <div className="mt-8 text-center text-xs text-slate-400">
            Keshri Travels CRM · Settings
          </div>
        </div>
      </main>
    </div>
  );
}

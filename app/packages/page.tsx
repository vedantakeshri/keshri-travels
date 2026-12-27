
"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Search,
  MapPin,
  Clock,
  Plane,
  SlidersHorizontal,
  Compass,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import WhatsAppButton from "../components/WhatsAppButton";

const PHONE = "919430557450";
const WHATSAPP = `https://wa.me/${PHONE}`;

const packages = [
  {
    id: 1,
    name: "Magical Kashmir",
    location: "Srinagar, Gulmarg & Pahalgam",
    category: "Domestic",
    duration: "5 Days / 4 Nights",
    price: "₹14,999",
    image:
      "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=900&q=85",
    description:
      "Experience beautiful valleys, peaceful lakes and breathtaking mountain views.",
    tag: "Popular",
  },
  {
    id: 2,
    name: "Himalayan Escape",
    location: "Manali, Himachal Pradesh",
    category: "Domestic",
    duration: "4 Days / 3 Nights",
    price: "₹9,999",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=900&q=85",
    description:
      "Discover snow-covered mountains, scenic roads and unforgettable adventures.",
    tag: "Best Seller",
  },
  {
    id: 3,
    name: "Serene Kerala",
    location: "Munnar & Alleppey",
    category: "Domestic",
    duration: "6 Days / 5 Nights",
    price: "₹16,999",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=900&q=85",
    description:
      "Relax among tea gardens, peaceful backwaters and beautiful landscapes.",
    tag: "Nature",
  },
  {
    id: 4,
    name: "Royal Rajasthan",
    location: "Jaipur, Jodhpur & Udaipur",
    category: "Domestic",
    duration: "5 Days / 4 Nights",
    price: "₹12,499",
    image:
      "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=900&q=85",
    description:
      "Explore royal palaces, historic forts and the colourful culture of Rajasthan.",
    tag: "Culture",
  },
  {
    id: 5,
    name: "Explore Dubai",
    location: "Dubai, UAE",
    category: "International",
    duration: "5 Days / 4 Nights",
    price: "₹39,999",
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&q=85",
    description:
      "Discover iconic architecture, desert experiences and luxury attractions.",
    tag: "International",
  },
  {
    id: 6,
    name: "Tropical Bali",
    location: "Bali, Indonesia",
    category: "International",
    duration: "6 Days / 5 Nights",
    price: "₹49,999",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900&q=85",
    description:
      "Enjoy tropical beaches, beautiful temples and relaxing island experiences.",
    tag: "Trending",
  },
  {
    id: 7,
    name: "Discover Sikkim",
    location: "Gangtok & Tsomgo Lake",
    category: "Domestic",
    duration: "4 Days / 3 Nights",
    price: "₹11,999",
    image:
      "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=900&q=85",
    description:
      "Experience mountain scenery, monasteries and the beauty of Northeast India.",
    tag: "Adventure",
  },
  {
    id: 8,
    name: "Thailand Getaway",
    location: "Bangkok & Pattaya",
    category: "International",
    duration: "5 Days / 4 Nights",
    price: "₹34,999",
    image:
      "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=900&q=85",
    description:
      "Explore vibrant cities, beautiful beaches and exciting local experiences.",
    tag: "Popular",
  },
];

const categories = ["All Packages", "Domestic", "International"];

export default function PackagesPage() {
  const [activeCategory, setActiveCategory] = useState("All Packages");
  const [search, setSearch] = useState("");

  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      const matchesCategory =
        activeCategory === "All Packages" ||
        pkg.category === activeCategory;

      const matchesSearch =
        pkg.name.toLowerCase().includes(search.toLowerCase()) ||
        pkg.location.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search]);

  const enquire = (packageName: string) => {
    const message = `Hello Keshri Travels! I am interested in the ${packageName} package. Please share more details.`;
    window.open(
      `${WHATSAPP}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <>
        <Navbar />
    <main className="min-h-screen bg-[#f7fafc] text-[#102b46]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#102b46] px-5 py-24 text-white sm:px-8 lg:py-32">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1800&q=85"
            alt="Mountain destination"
            className="h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#102b46] via-[#102b46]/90 to-[#102b46]/50" />
        </div>

        <div className="relative mx-auto max-w-7xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-300/10 px-4 py-2 text-xs font-semibold text-teal-200">
            <Sparkles size={14} />
            Explore the world with us
          </div>

          <h1 className="mt-7 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">
            Find your perfect
            <span className="block text-teal-400">holiday package.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-blue-100/75 sm:text-lg">
            From peaceful mountain escapes to international adventures,
            discover a journey that matches your dreams.
          </p>

          <div className="mt-8 flex items-center gap-3 text-sm text-blue-100">
            <Compass size={18} className="text-teal-400" />
            Explore handpicked travel experiences
          </div>
        </div>
      </section>

      {/* Packages */}
      <section className="px-5 py-16 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
                Our travel collection
              </p>
              <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
                Explore all packages
              </h2>
              <p className="mt-3 text-sm text-slate-500">
                Find your next unforgettable experience.
              </p>
            </div>

            {/* Search */}
            <div className="relative w-full lg:max-w-sm">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search destinations..."
                className="w-full rounded-xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <SlidersHorizontal size={18} className="mr-1 text-slate-400" />

            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-5 py-3 text-sm font-semibold transition ${
                  activeCategory === category
                    ? "bg-[#102b46] text-white shadow-lg shadow-[#102b46]/15"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-teal-500 hover:text-teal-700"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Package count */}
          <div className="mt-9 flex items-center justify-between border-b border-slate-200 pb-5">
            <p className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-bold text-[#102b46]">
                {filteredPackages.length}
              </span>{" "}
              travel packages
            </p>
          </div>

          {/* Package grid */}
          <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPackages.map((pkg) => (
              <article
                key={pkg.id}
                className="package-list-card group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm"
              >
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-[#102b46]/60 via-transparent to-transparent" />

                  <span className="absolute left-5 top-5 rounded-full border border-white/30 bg-white/90 px-4 py-2 text-xs font-bold text-[#102b46] backdrop-blur">
                    {pkg.tag}
                  </span>

                  <span className="absolute bottom-5 left-5 flex items-center gap-2 text-sm font-semibold text-white">
                    <MapPin size={16} />
                    {pkg.location}
                  </span>
                </div>

                <div className="p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
                      {pkg.category}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-slate-400">
                      <Clock size={14} />
                      {pkg.duration}
                    </span>
                  </div>

                  <h3 className="mt-4 text-xl font-bold transition group-hover:text-teal-700">
                    {pkg.name}
                  </h3>

                  <p className="mt-3 min-h-[72px] text-sm leading-6 text-slate-500">
                    {pkg.description}
                  </p>

                  <div className="mt-6 flex items-end justify-between border-t border-slate-100 pt-5">
                    <div>
                      <p className="text-xs text-slate-400">
                        Starting from
                      </p>
                      <p className="mt-1 text-2xl font-bold text-[#102b46]">
                        {pkg.price}
                        <span className="text-xs font-normal text-slate-400">
                          {" "} / person
                        </span>
                      </p>
                    </div>

                    <button
                      onClick={() => enquire(pkg.name)}
                      className="flex items-center gap-2 rounded-xl bg-[#102b46] px-4 py-3 text-xs font-bold text-white transition hover:-translate-y-1 hover:bg-teal-600"
                    >
                      Enquire
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filteredPackages.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center">
              <Search className="mx-auto text-slate-300" size={35} />
              <h3 className="mt-5 text-xl font-bold">
                No packages found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try searching for another destination.
              </p>
              <button
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All Packages");
                }}
                className="mt-5 text-sm font-bold text-teal-700"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-7 rounded-[30px] bg-[#102b46] px-8 py-12 text-center sm:px-12 lg:flex-row lg:text-left">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
              Need something special?
            </p>
            <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
              Let's plan a journey just for you.
            </h2>
            <p className="mt-3 text-sm text-blue-100/70">
              Contact our team for personalised travel assistance.
            </p>
          </div>

          <a
            href={`${WHATSAPP}?text=${encodeURIComponent("Hello Keshri Travels! I would like help planning a personalised holiday package.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-3 rounded-xl bg-teal-500 px-7 py-4 text-sm font-bold text-white transition hover:-translate-y-1 hover:bg-teal-400"
          >
            <MessageCircle size={18} />
            Talk to us
            <ArrowRight size={17} />
          </a>
        </div>
      </section>
    </main>
    <Footer />

    <WhatsAppButton
            message="Hello Keshri Travels! I would like to enquire about your services."
            className="whatsapp-float fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#20a66b] text-white shadow-xl shadow-emerald-900/20 transition hover:-translate-y-1 hover:bg-[#168a57]"
          >
            <MessageCircle size={26} />
          </WhatsAppButton>
    
    </>

  );
}

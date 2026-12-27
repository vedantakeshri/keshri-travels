"use client";

// import { useMemo, useState, type FormEvent } from "react";
import {
  useMemo,
  useState,
  useEffect,
  useRef,
  type FormEvent,
} from "react";
import Link from "next/link";
import { supabase } from "./lib/supabase";
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Plane,
  MapPin,
  CalendarDays,
  Clock3,
  Users,
  Star,
  ShieldCheck,
  Headphones,
  Compass,
  Globe2,
  Search,
  ChevronDown,
  ChevronRight,
  MessageCircle,
  Phone,
  Mail,
  CheckCircle2,
  Send,
  Palmtree,
  Mountain,
  Building2,
  Camera,
  Sparkles,
  Quote,
  Wallet,
  Luggage,
  Heart,
} from "lucide-react";

const PHONE = "919430557450";

const WHATSAPP = `https://wa.me/${PHONE}`;

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(element);
        }
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`reveal ${visible ? "reveal-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

const destinations = [
  {
    name: "Kashmir",
    country: "India",
    type: "Domestic",
    image:
      "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=900&q=85",
    description: "Discover the beauty of the Himalayas.",
  },
  {
    name: "Bali",
    country: "Indonesia",
    type: "International",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900&q=85",
    description: "Tropical escapes and unforgettable sunsets.",
  },
  {
    name: "Goa",
    country: "India",
    type: "Domestic",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=900&q=85",
    description: "Beachside relaxation and coastal adventures.",
  },
  {
    name: "Dubai",
    country: "UAE",
    type: "International",
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&q=85",
    description: "Luxury experiences and modern architecture.",
  },
  {
    name: "Sikkim",
    country: "India",
    type: "Domestic",
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=900&q=85",
    description: "Mountains, monasteries and beautiful valleys.",
  },
  {
    name: "Thailand",
    country: "Thailand",
    type: "International",
    image:
      "https://images.unsplash.com/photo-1528181304800-259b08848526?w=900&q=85",
    description: "Island adventures and vibrant culture.",
  },
];

const packages = [
  {
    id: 1,
    name: "Kashmir Paradise",
    location: "Srinagar, Gulmarg, Pahalgam",
    duration: "6 Days / 5 Nights",
    category: "Domestic",
    price: null,
    image:
      "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=900&q=85",
    description:
      "Experience beautiful valleys, peaceful lakes and breathtaking mountain views.",
    itinerary: [
      "Day 1: Arrival in Srinagar and local sightseeing.",
      "Day 2: Explore Dal Lake and Mughal Gardens.",
      "Day 3: Excursion to Gulmarg.",
      "Day 4: Explore Pahalgam.",
      "Day 5: Local sightseeing and shopping.",
      "Day 6: Departure.",
    ],
  },
  {
    id: 2,
    name: "Bali Escape",
    location: "Bali, Indonesia",
    duration: "5 Days / 4 Nights",
    category: "International",
    price: null,
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900&q=85",
    description:
      "Discover tropical beaches, beautiful temples and incredible island experiences.",
    itinerary: [
      "Day 1: Arrival in Bali.",
      "Day 2: Explore Ubud and its scenic attractions.",
      "Day 3: Beach and island experiences.",
      "Day 4: Temple visits and local exploration.",
      "Day 5: Departure.",
    ],
  },
  {
    id: 3,
    name: "Goa Getaway",
    location: "North Goa and South Goa",
    duration: "4 Days / 3 Nights",
    category: "Domestic",
    price: null,
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=900&q=85",
    description:
      "Enjoy beautiful beaches, coastal scenery and a relaxing holiday.",
    itinerary: [
      "Day 1: Arrival and hotel check-in.",
      "Day 2: North Goa sightseeing.",
      "Day 3: South Goa exploration.",
      "Day 4: Departure.",
    ],
  },
  {
    id: 4,
    name: "Dubai Explorer",
    location: "Dubai, UAE",
    duration: "5 Days / 4 Nights",
    category: "International",
    price: null,
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&q=85",
    description:
      "Explore iconic landmarks, desert experiences and modern city attractions.",
    itinerary: [
      "Day 1: Arrival in Dubai.",
      "Day 2: Dubai city tour.",
      "Day 3: Desert safari experience.",
      "Day 4: Shopping and leisure.",
      "Day 5: Departure.",
    ],
  },
  {
    id: 5,
    name: "Sikkim Adventure",
    location: "Gangtok, Tsomgo Lake",
    duration: "5 Days / 4 Nights",
    category: "Domestic",
    price: null,
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=900&q=85",
    description:
      "Explore Himalayan landscapes, mountain lakes and peaceful hill towns.",
    itinerary: [
      "Day 1: Arrival in Gangtok.",
      "Day 2: Gangtok local sightseeing.",
      "Day 3: Tsomgo Lake excursion, subject to permits and weather.",
      "Day 4: Local exploration.",
      "Day 5: Departure.",
    ],
  },
  {
    id: 6,
    name: "Thailand Discovery",
    location: "Bangkok and Phuket",
    duration: "6 Days / 5 Nights",
    category: "International",
    price: null,
    image:
      "https://images.unsplash.com/photo-1528181304800-259b08848526?w=900&q=85",
    description:
      "Enjoy tropical islands, city experiences and beautiful beaches.",
    itinerary: [
      "Day 1: Arrival in Bangkok.",
      "Day 2: Bangkok city exploration.",
      "Day 3: Travel to Phuket.",
      "Day 4: Island excursion.",
      "Day 5: Leisure and local sightseeing.",
      "Day 6: Departure.",
    ],
  },
];

const testimonials = [
  {
    name: "Customer feedback",
    location: "Travel booking",
    rating: 5,
    review:
      "This space is reserved for a verified customer review about their booking experience.",
  },
  {
    name: "Customer feedback",
    location: "Holiday packages",
    rating: 5,
    review:
      "Add a genuine customer experience here after receiving permission to publish it.",
  },
  {
    name: "Customer feedback",
    location: "Travel assistance",
    rating: 5,
    review:
      "Share real feedback about the service and assistance your customers received.",
  },
];

function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-teal-600">
        {eyebrow}
      </p>
      <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#102b46] sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mt-5 text-sm leading-7 text-slate-500 sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

function WhatsAppButton({
  children,
  message,
  className = "",
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <a
      href={`${WHATSAPP}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    ["Home", "#home"],
    ["Destinations", "#destinations"],
    ["Packages", "#packages"],
    ["About", "#about"],
    ["Contact", "#contact"],
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">

        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102b46] text-xl font-black text-teal-400">
            K
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-[#102b46]">
              KESHRI <span className="text-teal-600">TRAVELS</span>
            </h1>
            <p className="text-[9px] font-bold tracking-[0.2em] text-slate-400">
              EXPLORE WITHOUT LIMITS
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {links.map(([label, href]) => (
            <a
              key={label}
              href={href}
              className="text-sm font-semibold text-slate-600 transition hover:text-teal-600"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <a
            href={`tel:+${PHONE}`}
            className="text-sm font-bold text-[#102b46]"
          >
            +91 94305 57450
          </a>
          <WhatsAppButton
            message="Hello Keshri Travels! I would like to enquire about your travel services."
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-700"
          >
            <MessageCircle size={17} />
            WhatsApp
          </WhatsAppButton>
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          className="rounded-xl border border-slate-200 p-2.5 text-[#102b46] lg:hidden"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {menuOpen && (
       <nav className="mobile-menu border-t border-slate-100 bg-white px-5 py-4 lg:hidden">
          {links.map(([label, href]) => (
            <a
              key={label}
              href={href}
              onClick={() => setMenuOpen(false)}
              className="block border-b border-slate-100 py-3 text-sm font-semibold text-[#102b46]"
            >
              {label}
            </a>
          ))}
          <a
            href={`tel:+${PHONE}`}
            className="mt-4 block font-bold text-teal-700"
          >
            Call +91 94305 57450
          </a>
        </nav>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#102b46] text-white"
    >
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=2000&q=90"
          alt="Beautiful mountain travel destination"
          className="h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#102b46] via-[#102b46]/90 to-[#102b46]/40" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[1.1fr_.9fr] lg:py-36">

        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-300/10 px-4 py-2 text-xs font-semibold text-teal-200">
            <Sparkles size={14} />
            Discover the world with Keshri Travels
          </div>

          <h2 className="mt-8 max-w-3xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Your journey.
            <span className="block text-teal-400">
              Your story.
            </span>
            <span className="block">Our expertise.</span>
          </h2>

          <p className="mt-7 max-w-xl text-base leading-8 text-blue-100/75 sm:text-lg">
            Discover incredible destinations, explore holiday packages
            and get personalised travel assistance for your next adventure.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a
              href="#packages"
              className="inline-flex items-center justify-center gap-3 rounded-xl bg-teal-500 px-7 py-4 text-sm font-bold text-white transition hover:-translate-y-1 hover:bg-teal-400"
            >
              Explore Packages
              <ArrowRight size={17} />
            </a>

            <a
              href="#destinations"
              className="inline-flex items-center justify-center gap-3 rounded-xl border border-white/25 bg-white/10 px-7 py-4 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
            >
              Discover Destinations
              <Compass size={17} />
            </a>
          </div>

          <div className="mt-12 flex flex-wrap gap-8 border-t border-white/15 pt-7">
            <div>
              <p className="text-xl font-bold text-white">Domestic</p>
              <p className="mt-1 text-xs text-blue-200">Travel across India</p>
            </div>
            <div>
              <p className="text-xl font-bold text-white">International</p>
              <p className="mt-1 text-xs text-blue-200">Explore the world</p>
            </div>
            <div>
              <p className="text-xl font-bold text-white">Personalised</p>
              <p className="mt-1 text-xs text-blue-200">Travel enquiries</p>
            </div>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="relative overflow-hidden rounded-[28px] border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-md">
            <img
              src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1000&q=90"
              alt="Scenic holiday destination"
              className="h-[420px] w-full rounded-[22px] object-cover"
            />

            <div className="absolute inset-x-6 bottom-6 rounded-2xl border border-white/20 bg-[#102b46]/85 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-teal-300">FIND YOUR NEXT ESCAPE</p>
                  <h3 className="mt-2 text-2xl font-bold">
                    Adventure awaits.
                  </h3>
                </div>
                <div className="rounded-xl bg-teal-500 p-3">
                  <Plane size={23} />
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -left-5 top-12 hidden rounded-2xl bg-white p-4 text-[#102b46] shadow-xl sm:block">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-teal-50 p-3 text-teal-600">
                <ShieldCheck size={23} />
              </div>
              <div>
                <p className="text-sm font-bold">Travel assistance</p>
                <p className="text-xs text-slate-400">Here to help you</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SearchPackages({
  onSearch,
}: {
  onSearch: (value: string) => void;
}) {
  const [destination, setDestination] = useState("");
  const [category, setCategory] = useState("All");

  function submit(e: FormEvent) {
    e.preventDefault();
    onSearch(destination);
    document.getElementById("packages")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  return (
    <section className="relative z-20 mx-auto -mt-10 max-w-6xl px-5">
      <form
        onSubmit={submit}
        className="grid gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xl shadow-[#102b46]/10 md:grid-cols-[1fr_1fr_auto] md:items-end md:p-7"
      >
        <label className="block">
          <span className="mb-2 flex items-center gap-2 text-xs font-bold text-[#102b46]">
            <MapPin size={16} className="text-teal-600" />
            Where do you want to go?
          </span>
          <input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Search destinations..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-teal-500"
          />
        </label>

        <label className="block">
          <span className="mb-2 flex items-center gap-2 text-xs font-bold text-[#102b46]">
            <Globe2 size={16} className="text-teal-600" />
            Travel category
          </span>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              onSearch(e.target.value === "All" ? destination : `${destination} ${e.target.value}`);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-teal-500"
          >
            <option value="All">All destinations</option>
            <option value="Domestic">Domestic</option>
            <option value="International">International</option>
          </select>
        </label>

        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-xl bg-[#102b46] px-8 py-4 text-sm font-bold text-white transition hover:bg-teal-700"
        >
          <Search size={17} />
          Search Trips
        </button>
      </form>
    </section>
  );
}

function Destinations() {
  return (
    <section id="destinations" className="scroll-mt-24 px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionTitle
            eyebrow="Explore the world"
            title={
              <>
                Find your next
                <span className="text-teal-600"> destination.</span>
              </>
            }
            description="From beautiful Indian landscapes to exciting international escapes, discover somewhere new."
          />
          <Link
            href="/packages"
            className="flex items-center gap-2 text-sm font-bold text-teal-700"
          >
            Explore all packages <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <a
              href="#packages"
              key={destination.name}
              className="destination-cardgroup relative h-[320px] overflow-hidden rounded-2xl bg-[#102b46]"
            >
              <img
                src={destination.image}
                alt={destination.name}
                loading="lazy"
                className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#081c30] via-[#081c30]/10 to-transparent" />

              <div className="absolute left-5 top-5 rounded-full border border-white/30 bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur">
                {destination.type}
              </div>

              <div className="absolute bottom-0 p-6 text-white">
                <p className="flex items-center gap-2 text-xs text-teal-300">
                  <MapPin size={14} />
                  {destination.country}
                </p>
                <h3 className="mt-2 text-2xl font-bold">
                  {destination.name}
                </h3>
                <p className="mt-2 text-sm text-white/70">
                  {destination.description}
                </p>
                <p className="mt-4 flex items-center gap-2 text-sm font-bold text-teal-300">
                  Explore destination <ArrowRight size={16} />
                </p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function PackageCard({
  item,
}: {
  item: (typeof packages)[number];
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="package-card group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-[#102b46]/10">
      <div className="relative h-56 overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />

        <span className="absolute left-4 top-4 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#102b46]">
          {item.category}
        </span>

        <span className="absolute bottom-4 right-4 rounded-full bg-[#102b46]/90 px-4 py-2 text-xs font-semibold text-white backdrop-blur">
          <Clock3 size={13} className="mr-1 inline" />
          {item.duration}
        </span>
      </div>

      <div className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[#102b46]">
              {item.name}
            </h3>
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
              <MapPin size={14} />
              {item.location}
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-7 text-slate-500">
          {item.description}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              PACKAGE PRICE
            </p>
            <p className="mt-1 text-lg font-bold text-[#102b46]">
              Quote on request
            </p>
          </div>

          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-xs font-bold text-teal-700"
          >
            Itinerary
            <ChevronDown
              size={16}
              className={`transition ${expanded ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        {expanded && (
          <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#102b46]">
              Suggested itinerary
            </p>
            {item.itinerary.map((day, index) => (
              <div key={index} className="flex gap-3 text-xs leading-6 text-slate-600">
                <CheckCircle2
                  size={15}
                  className="mt-1 shrink-0 text-teal-600"
                />
                {day}
              </div>
            ))}
          </div>
        )}

        <WhatsAppButton
          message={`Hello Keshri Travels! I am interested in your ${item.name} package. Please share the pricing, itinerary, availability and booking details.`}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#102b46] px-5 py-4 text-sm font-bold text-white transition hover:bg-teal-700"
        >
          Enquire About Package
          <ArrowRight size={16} />
        </WhatsAppButton>
      </div>
    </article>
  );
}

function PackagesSection({
  search,
}: {
  search: string;
}) {
  const [filter, setFilter] = useState("All");

  const filteredPackages = useMemo(() => {
    const query = search.toLowerCase().trim();

    return packages.filter((item) => {
      const matchesCategory =
        filter === "All" || item.category === filter;

      const matchesSearch =
        !query ||
        `${item.name} ${item.location} ${item.category}`
          .toLowerCase()
          .includes(query) ||
        (query === "all" && true);

      return matchesCategory && matchesSearch;
    });
  }, [filter, search]);

  return (
    <section
      id="packages"
      className="scroll-mt-24 bg-[#f4f8fa] px-5 py-24 sm:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Curated travel experiences"
          title={
            <>
              Popular holiday
              <span className="text-teal-600"> packages.</span>
            </>
          }
          description="Explore our sample travel itineraries. Every trip can be discussed and customised according to your travel dates and requirements."
        />

        <div className="mt-10 flex flex-wrap gap-3">
          {["All", "Domestic", "International"].map((category) => (
            <button
              key={category}
              onClick={() => setFilter(category)}
              className={`rounded-full px-6 py-3 text-sm font-bold transition ${
                filter === category
                  ? "bg-[#102b46] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-teal-500"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPackages.map((item) => (
            <PackageCard key={item.id} item={item} />
          ))}
        </div>

        {filteredPackages.length === 0 && (
          <div className="rounded-2xl bg-white py-16 text-center">
            <Search className="mx-auto text-slate-300" size={36} />
            <h3 className="mt-4 font-bold text-[#102b46]">
              No packages found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try searching for another destination.
            </p>
          </div>
        )}

        <div className="mt-12 rounded-2xl bg-[#102b46] p-8 text-white sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
              YOUR DREAM TRIP
            </p>
            <h3 className="mt-3 text-2xl font-bold">
              Can't find your perfect package?
            </h3>
            <p className="mt-2 text-sm text-blue-100/60">
              Tell us your destination and we'll discuss a custom itinerary.
            </p>
          </div>
          <WhatsAppButton
            message="Hello Keshri Travels! I would like to plan a customised holiday package."
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-4 text-sm font-bold text-white transition hover:bg-teal-400 sm:mt-0"
          >
            Plan My Trip <ArrowRight size={17} />
          </WhatsAppButton>
        </div>
      </div>
    </section>
  );
}

function WhyChooseUs() {
  const benefits = [
    {
      icon: Headphones,
      title: "Personal Assistance",
      description:
        "Get guidance and assistance throughout your travel enquiry.",
    },
    {
      icon: Compass,
      title: "Travel Planning",
      description:
        "Explore travel options and itineraries based on your requirements.",
    },
    {
      icon: ShieldCheck,
      title: "Transparent Enquiries",
      description:
        "Discuss pricing, availability and booking conditions before confirming.",
    },
    {
      icon: Wallet,
      title: "Flexible Options",
      description:
        "Explore travel choices that align with your dates and budget.",
    },
  ];

  return (

<section className="why-section relative overflow-hidden bg-[#f7fafc] px-5 py-24 sm:px-8 lg:py-28">
  {/* Decorative background */}
  <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-teal-100/60 blur-[100px]" />
  <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-blue-100/60 blur-[100px]" />

  <div className="relative mx-auto max-w-7xl">
    <div className="why-heading">
      <SectionTitle
        eyebrow="Why Keshri Travels"
        title={
          <>
            More than booking.
            <span className="text-teal-600"> Better assistance.</span>
          </>
        }
        description="A convenient starting point for exploring travel options and getting help with your travel plans."
      />
    </div>

    <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {benefits.map(({ icon: Icon, title, description }, index) => (
        <div
          key={title}
          className="why-card group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_8px_30px_rgba(16,43,70,0.03)]"
          style={{ animationDelay: `${index * 150}ms` }}
        >
          {/* Hover gradient */}
          <div className="why-card-glow absolute inset-0 bg-gradient-to-br from-teal-50 via-white to-blue-50 opacity-0" />

          <div className="relative z-10">
            <div className="flex items-start justify-between">
              <div className="why-icon flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <Icon size={27} strokeWidth={1.8} />
              </div>

              <span className="text-sm font-semibold tracking-widest text-slate-200 transition-colors duration-300 group-hover:text-teal-600">
                0{index + 1}
              </span>
            </div>

            <h3 className="mt-8 text-lg font-bold text-[#102b46] transition-colors duration-300 group-hover:text-teal-700">
              {title}
            </h3>

            <p className="mt-3 text-sm leading-7 text-slate-500">
              {description}
            </p>

            <div className="mt-7 h-1 w-10 rounded-full bg-teal-500 transition-all duration-500 group-hover:w-20" />
          </div>
        </div>
      ))}
    </div>

    {/* Bottom trust message */}
    <div className="why-bottom mt-14 flex flex-col items-center justify-between gap-5 rounded-3xl bg-[#102b46] px-8 py-8 text-center sm:flex-row sm:text-left">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">
          Your journey starts here
        </p>
        <h3 className="mt-2 text-xl font-bold text-white sm:text-2xl">
          Planning your next trip?
        </h3>
        <p className="mt-2 text-sm text-blue-100/70">
          Let us help you explore your travel options.
        </p>
      </div>

      <a
        href="#contact"
        className="inline-flex shrink-0 items-center gap-3 rounded-xl bg-teal-500 px-6 py-4 text-sm font-bold text-white transition duration-300 hover:-translate-y-1 hover:bg-teal-400 hover:shadow-lg hover:shadow-teal-500/20"
      >
        Plan Your Journey
        <ArrowRight size={17} />
      </a>
    </div>
  </div>
</section>

  );
}

function Testimonials() {
  return (
    <section className="bg-[#f4f8fa] px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Customer experiences"
          title={
            <>
              Stories that inspire
              <span className="text-teal-600"> every journey.</span>
            </>
          }
          description="Customer feedback will help new travellers understand the service experience."
        />

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((item, index) => (
            <article
              key={index}
              className="rounded-2xl border border-slate-200 bg-white p-7"
            >
              <Quote size={30} className="text-teal-500" />

              <div className="mt-5 flex gap-1">
                {Array.from({ length: item.rating }).map((_, i) => (
                  <Star
                    key={i}
                    size={15}
                    className="fill-amber-400 text-amber-400"
                  />
                ))}
              </div>

              <p className="mt-5 text-sm leading-7 text-slate-600">
                "{item.review}"
              </p>

              <div className="mt-7 border-t border-slate-100 pt-5">
                <p className="font-bold text-[#102b46]">
                  {item.name}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {item.location}
                </p>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-5 text-xs text-slate-400">
          Replace these demonstration entries with verified customer reviews
          before publishing.
        </p>
      </div>
    </section>
  );
}

function About() {
  return (
    <section
      id="about"
      className="scroll-mt-24 px-5 py-24 sm:px-8"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">

        <div className="relative">
          <img
            src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200&q=90"
            alt="Beautiful travel landscape"
            loading="lazy"
            className="h-[430px] w-full rounded-[28px] object-cover"
          />
          <div className="absolute -bottom-6 -right-4 hidden rounded-2xl bg-white p-6 shadow-xl sm:block">
            <Compass className="text-teal-600" size={30} />
            <p className="mt-3 text-sm font-bold text-[#102b46]">
              Explore more.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Travel your way.
            </p>
          </div>
        </div>

        <div>
          <SectionTitle
            eyebrow="About Keshri Travels"
            title={
              <>
                Making travel
                <span className="text-teal-600"> simpler.</span>
              </>
            }
            description="Keshri Travels is based in Danapur Cantt, Patna, Bihar. We assist customers with travel booking enquiries, holiday package ideas and a range of digital services."
          />

          <div className="mt-8 space-y-5">
            {[
              "Domestic and international travel enquiries.",
              "Holiday packages and personalised itinerary discussions.",
              "Flight and bus booking assistance.",
              "Friendly local customer support.",
            ].map((item) => (
              <div key={item} className="flex items-start gap-3">
                <CheckCircle2
                  size={19}
                  className="mt-0.5 shrink-0 text-teal-600"
                />
                <p className="text-sm text-slate-600">{item}</p>
              </div>
            ))}
          </div>

          <a
            href="#contact"
            className="mt-9 inline-flex items-center gap-3 rounded-xl bg-[#102b46] px-7 py-4 text-sm font-bold text-white transition hover:bg-teal-700"
          >
            Contact Our Team <ArrowRight size={17} />
          </a>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [service, setService] = useState("Holiday Packages");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [destination, setDestination] = useState("");




async function sendEnquiry(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();

  if (isSubmitting) return;

  const cleanName = name.trim();
  const cleanMobile = mobile.trim();
  const cleanService = service.trim();
  const cleanDestination = destination.trim();
  const cleanMessage = message.trim();

  if (!cleanName || !/^[0-9]{10}$/.test(cleanMobile) || !cleanService) {
    setError("Please enter valid enquiry details.");
    return;
  }

  setIsSubmitting(true);
  setError("");
  setSuccessMessage("");

  try {
    const fullMessage = [
      cleanDestination ? `Destination: ${cleanDestination}` : "",
      cleanMessage ? `Additional details: ${cleanMessage}` : "",
    ].filter(Boolean).join("\n");

    const { error: dbError } = await supabase
      .from("enquiries")
      .insert({
        name: cleanName,
        phone: cleanMobile,
        service: cleanService,
        message: fullMessage || null,
        status: "New",
      });

    if (dbError) throw dbError;

    const whatsappMessage = `Hello ${cleanName}! 👋

Thank you for contacting *Keshri Travels*.

We have successfully received your enquiry.

📋 *Your Enquiry Details*
━━━━━━━━━━━━━━━━
Name: ${cleanName}
Mobile: ${cleanMobile}
Service: ${cleanService}
Destination: ${cleanDestination || "Not specified"}
Additional Details: ${cleanMessage || "Not specified"}
━━━━━━━━━━━━━━━━

✅ Your enquiry has been registered successfully.

Our team will review your requirements and contact you shortly.

Thank you for choosing *Keshri Travels*! ✈️`;

    setSuccessMessage(
      "Your enquiry has been received! Our team will contact you shortly."
    );

    setName("");
    setMobile("");
    setService("Holiday Packages");
    setDestination("");
    setMessage("");

    window.open(
      `${WHATSAPP}?text=${encodeURIComponent(whatsappMessage)}`,
      "_blank"
    );

  } catch (err: any) {
    console.error("Enquiry submission failed:", err);
    setError(err?.message || "Unable to submit your enquiry. Please try again.");
  } finally {
    setIsSubmitting(false);
  }
}





  return (
    <section
      id="contact"
      className="scroll-mt-24 bg-[#f4f8fa] px-5 py-24 sm:px-8"
    >
      <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[.85fr_1.15fr]">

        <div>
          <SectionTitle
            eyebrow="Let's plan together"
            title={
              <>
                Your next journey
                <span className="text-teal-600"> starts here.</span>
              </>
            }
            description="Have a destination in mind? Need help with a booking? Share your requirements and our team will assist you."
          />

          <div className="mt-10 space-y-6">
            <a
              href={`tel:+${PHONE}`}
              className="flex items-center gap-4"
            >
              <div className="rounded-xl bg-white p-4 text-teal-600 shadow-sm">
                <Phone size={22} />
              </div>
              <div>
                <p className="text-xs text-slate-400">CALL US</p>
                <p className="mt-1 font-bold text-[#102b46]">
                  +91 94305 57450
                </p>
              </div>
            </a>

            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-white p-4 text-teal-600 shadow-sm">
                <MapPin size={22} />
              </div>
              <div>
                <p className="text-xs text-slate-400">OUR LOCATION</p>
                <p className="mt-1 font-bold text-[#102b46]">
                  Danapur Cantt, Patna, Bihar
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-white p-4 text-teal-600 shadow-sm">
                <MessageCircle size={22} />
              </div>
              <div>
                <p className="text-xs text-slate-400">WHATSAPP</p>
                <p className="mt-1 font-bold text-[#102b46]">
                  Chat with our team
                </p>
              </div>
            </div>
          </div>

          <WhatsAppButton
            message="Hello Keshri Travels! I would like to enquire about a trip."
            className="mt-9 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-4 text-sm font-bold text-white transition hover:bg-teal-700"
          >
            <MessageCircle size={18} />
            Chat on WhatsApp
          </WhatsAppButton>
        </div>

    
<form
  onSubmit={sendEnquiry}
  className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-xl shadow-[#102b46]/5 sm:p-9"
>
  <div className="border-b border-slate-100 pb-6">
    <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
      TRAVEL ENQUIRY
    </p>

    <h3 className="mt-3 text-2xl font-bold text-[#102b46]">
      Tell us about your trip.
    </h3>

    <p className="mt-2 text-sm text-slate-400">
      Share your requirements and our travel experts will assist you.
    </p>
  </div>

  <div className="mt-7 grid gap-5 sm:grid-cols-2">
    <label className="text-sm font-semibold text-[#102b46]">
      Full name *
      <input
        required
        minLength={2}
        maxLength={100}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Enter your full name"
        className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-normal outline-none transition focus:border-teal-500 focus:bg-white"
      />
    </label>

    <label className="text-sm font-semibold text-[#102b46]">
      Mobile number *
      <input
        required
        type="tel"
        inputMode="numeric"
        pattern="[0-9]{10}"
        maxLength={10}
        value={mobile}
        onChange={(e) =>
          setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
        }
        placeholder="Enter 10-digit mobile number"
        className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-normal outline-none transition focus:border-teal-500 focus:bg-white"
      />
    </label>
  </div>

  <div className="mt-5 grid gap-5 sm:grid-cols-2">
    <label className="text-sm font-semibold text-[#102b46]">
      Travel destination
      <input
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
        placeholder="e.g. Kashmir, Bali, Dubai"
        className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-normal outline-none transition focus:border-teal-500 focus:bg-white"
      />
    </label>

    <label className="text-sm font-semibold text-[#102b46]">
      Service required *
      <select
        required
        value={service}
        onChange={(e) => setService(e.target.value)}
        className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-normal outline-none focus:border-teal-500 focus:bg-white"
      >
        <option value="Holiday Packages">Holiday Packages</option>
        <option value="Flight Booking">Flight Booking</option>
        <option value="Bus Booking">Bus Booking</option>
        <option value="Domestic Travel">Domestic Travel</option>
        <option value="International Travel">International Travel</option>
        <option value="Customised Trip">Customised Trip</option>
        <option value="Other Enquiry">Other Enquiry</option>
      </select>
    </label>
  </div>

  <label className="mt-5 block text-sm font-semibold text-[#102b46]">
    Additional details
    <textarea
      rows={4}
      maxLength={1000}
      value={message}
      onChange={(e) => setMessage(e.target.value)}
      placeholder="Travel dates, number of travellers, budget, special requirements..."
      className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-normal outline-none transition focus:border-teal-500 focus:bg-white"
    />
  </label>

  {error && (
    <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
      {error}
    </p>
  )}

  {successMessage && (
    <div role="status" className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-4">
      <p className="font-bold text-teal-800">
        ✓ Enquiry received successfully!
      </p>
      <p className="mt-1 text-sm text-teal-700">
        {successMessage}
      </p>
    </div>
  )}

  <button
    disabled={isSubmitting}
    type="submit"
    className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-[#102b46] px-6 py-4 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
  >
    {isSubmitting ? "Submitting enquiry..." : "Submit Enquiry"}
    <Send size={17} />
  </button>

  <p className="mt-4 text-center text-xs text-slate-400">
    Secure enquiry submission • Quick assistance • WhatsApp confirmation
  </p>
</form>

      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-[#0b2035] px-5 py-16 text-white sm:px-8">
      <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-4">

        <div className="md:col-span-2">
          <h2 className="text-2xl font-black">
            KESHRI <span className="text-teal-400">TRAVELS</span>
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-7 text-blue-100/60">
            Discover new destinations, explore holiday packages and
            get travel assistance with Keshri Travels, Danapur Cantt, Patna.
          </p>

          <div className="mt-6 flex gap-3">
            <a href="#" aria-label="Instagram" className="rounded-xl bg-white/10 p-3 transition hover:bg-teal-600">
             
  <svg
  xmlns="http://www.w3.org/2000/svg"
  width="20"
  height="20"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="2"
  strokeLinecap="round"
  strokeLinejoin="round"
  aria-label="Instagram"
>
  <rect x="2" y="2" width="20" height="20" rx="5" />
  <circle cx="12" cy="12" r="4" />
  <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
</svg>


            </a>
            <a href="#" aria-label="Facebook" className="rounded-xl bg-white/10 p-3 transition hover:bg-teal-600">
              <svg
  xmlns="http://www.w3.org/2000/svg"
  width="20"
  height="20"
  viewBox="0 0 24 24"
  fill="currentColor"
  aria-label="Facebook"
>
  <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.6V3.9c-.8-.1-1.6-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3V10H7.2v3h2.8v8h3.5Z" />
</svg>
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-bold">Quick Links</h3>
          <div className="mt-5 grid gap-4 text-sm text-blue-100/60">
            <a href="#home" className="hover:text-teal-400">Home</a>
            <a href="#destinations" className="hover:text-teal-400">Destinations</a>
            <a href="#packages" className="hover:text-teal-400">Packages</a>
            <a href="#about" className="hover:text-teal-400">About Us</a>
            <a href="#contact" className="hover:text-teal-400">Contact</a>
          </div>
        </div>

        <div>
          <h3 className="font-bold">Contact Us</h3>
          <div className="mt-5 space-y-4 text-sm text-blue-100/60">
            <p className="flex gap-3">
              <MapPin size={17} className="shrink-0 text-teal-400" />
              Danapur Cantt, Patna, Bihar
            </p>
            <a href={`tel:+${PHONE}`} className="flex gap-3 hover:text-white">
              <Phone size={17} className="text-teal-400" />
              +91 94305 57450
            </a>
            <a href={WHATSAPP} target="_blank" rel="noreferrer" className="flex gap-3 hover:text-white">
              <MessageCircle size={17} className="text-teal-400" />
              WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-7xl border-t border-white/10 pt-7">
        <p className="text-xs leading-6 text-blue-100/40">
          All travel packages are indicative and subject to availability,
          confirmation and applicable terms. Final pricing and itinerary
          will be shared after enquiry. Keshri Travels is not a bank,
          government portal or investment adviser.
        </p>
        <p className="mt-5 text-xs text-blue-100/40">
          © 2026 Keshri Travels. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default function Home() {
  const [search, setSearch] = useState("");

  return (
    <main className="min-h-screen overflow-hidden bg-white font-sans text-[#102b46] selection:bg-teal-100">

      <div className="bg-[#102b46] px-4 py-2.5 text-center text-xs font-medium text-white">
        <span className="text-teal-400">✦</span>
        Discover more. Travel better. Explore with Keshri Travels.
      </div>



      <Navbar />

<Hero />

<SearchPackages onSearch={setSearch} />

<Reveal>
  <Destinations />
</Reveal>

<Reveal>
  <PackagesSection search={search} />
</Reveal>

<Reveal>
  <WhyChooseUs />
</Reveal>

<Reveal>
  <Testimonials />
</Reveal>

<Reveal>
  <About />
</Reveal>

<Reveal>
  <Contact />
</Reveal>

<Footer />

      <WhatsAppButton
        message="Hello Keshri Travels! I would like to enquire about your services."
        className="whatsapp-float fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#20a66b] text-white shadow-xl shadow-emerald-900/20 transition hover:-translate-y-1 hover:bg-[#168a57]"
      >
        <MessageCircle size={26} />
      </WhatsAppButton>

    </main>
  );
}

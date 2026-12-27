
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wallet,
  MessageCircle,
} from "lucide-react";
import WhatsAppButton from "../components/WhatsAppButton";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const PHONE = "919122126074";

const benefits = [
  {
    icon: HeartHandshake,
    title: "Personal Assistance",
    description:
      "We believe every traveller deserves personal attention and support throughout their journey.",
  },
  {
    icon: Wallet,
    title: "Affordable Travel",
    description:
      "Explore suitable travel options and holiday packages that match your budget.",
  },
  {
    icon: ShieldCheck,
    title: "Reliable Support",
    description:
      "Get assistance with travel enquiries, bookings and important travel-related information.",
  },
  {
    icon: Compass,
    title: "Multiple Destinations",
    description:
      "Discover beautiful destinations and plan memorable journeys with our assistance.",
  },
];

export default function AboutPage() {
  return (
    <>
        <Navbar />
    <main className="overflow-hidden bg-white">

      {/* Hero */}
      <section className="relative bg-[#0b2035] px-5 py-24 text-white sm:px-8 lg:py-32">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-teal-400">
              <Sparkles size={15} />
              Get to know us
            </div>

            <h1 className="text-4xl font-black leading-tight sm:text-5xl lg:text-7xl">
              Your Journey,
              <span className="block text-teal-400">
                Our Passion.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-8 text-blue-100/70 sm:text-lg">
              At Keshri Travels, we believe every journey creates
              a story. We are here to help you explore destinations,
              discover travel opportunities and plan memorable experiences.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/packages"
                className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-4 text-sm font-bold text-white transition hover:bg-teal-700"
              >
                Explore Packages
                <ArrowRight size={18} />
              </Link>

              <a
                href={`tel:+${PHONE}`}
                className="rounded-xl border border-white/20 px-6 py-4 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Call Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* About Introduction */}
      <section className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">

          <div className="relative">
            <div className="rounded-[32px] bg-[#102b46] p-8 sm:p-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500 text-white">
                <Compass size={32} />
              </div>

              <p className="mt-8 text-sm font-bold uppercase tracking-[0.2em] text-teal-400">
                Keshri Travels
              </p>

              <h2 className="mt-4 text-3xl font-black leading-tight text-white sm:text-4xl">
                Making Every Journey
                <span className="text-teal-400"> Meaningful.</span>
              </h2>

              <p className="mt-6 text-sm leading-8 text-blue-100/60">
                Your travel plans deserve attention, care and the
                right assistance. We aim to make travel planning
                easier and more convenient for every customer.
              </p>

              <div className="mt-8 flex items-center gap-3 border-t border-white/10 pt-7">
                <MapPin className="text-teal-400" size={21} />
                <span className="text-sm font-semibold text-white">
                  Danapur Cantt, Patna, Bihar
                </span>
              </div>
            </div>

            <div className="absolute -bottom-5 -right-5 -z-10 h-full w-full rounded-[32px] border-2 border-teal-500/20" />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
              Who We Are
            </p>

            <h2 className="mt-4 text-3xl font-black leading-tight text-[#102b46] sm:text-4xl">
              Travel Assistance You Can Count On
            </h2>

            <p className="mt-6 text-base leading-8 text-slate-500">
              Keshri Travels is a travel and online services business
              based in Danapur Cantt, Patna, Bihar. We aim to provide
              convenient travel-related assistance and help customers
              find suitable travel solutions.
            </p>

            <p className="mt-5 text-base leading-8 text-slate-500">
              From exploring holiday destinations to making travel
              enquiries, our goal is to offer a simple and helpful
              experience with personal attention.
            </p>

            <div className="mt-8 space-y-4">
              {[
                "Customer-focused travel assistance",
                "Holiday package enquiries",
                "Personalised travel guidance",
                "Easy communication and support",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle2
                    size={20}
                    className="shrink-0 text-teal-600"
                  />
                  <span className="text-sm font-semibold text-slate-700">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Mission and Vision */}
      <section className="bg-slate-50 px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
              What Drives Us
            </p>

            <h2 className="mt-4 text-3xl font-black text-[#102b46] sm:text-4xl">
              Our Mission & Vision
            </h2>

            <p className="mt-5 text-sm leading-7 text-slate-500">
              Building better travel experiences through convenience,
              personal attention and customer-focused service.
            </p>
          </div>

          <div className="mt-14 grid gap-7 md:grid-cols-2">
            <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <Target size={28} />
              </div>

              <h3 className="mt-7 text-2xl font-black text-[#102b46]">
                Our Mission
              </h3>

              <p className="mt-4 text-sm leading-8 text-slate-500">
                To make travel planning more accessible, convenient
                and customer-friendly by providing helpful guidance,
                suitable options and reliable communication.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#102b46]">
                <Sparkles size={28} />
              </div>

              <h3 className="mt-7 text-2xl font-black text-[#102b46]">
                Our Vision
              </h3>

              <p className="mt-4 text-sm leading-8 text-slate-500">
                To become a trusted travel assistance brand that
                connects more people with destinations and makes
                their travel experiences easier and more enjoyable.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-7xl">

          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
              Why Keshri Travels
            </p>

            <h2 className="mt-4 text-3xl font-black text-[#102b46] sm:text-4xl">
              A Better Way to Plan Your Journey
            </h2>

            <p className="mt-5 text-sm leading-7 text-slate-500">
              We focus on making your travel planning experience
              simple, convenient and customer-friendly.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;

              return (
                <div
                  key={benefit.title}
                  className="group rounded-3xl border border-slate-100 bg-white p-7 transition-all duration-300 hover:-translate-y-2 hover:border-teal-100 hover:shadow-xl hover:shadow-slate-200/60"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 transition group-hover:bg-teal-600 group-hover:text-white">
                    <Icon size={27} />
                  </div>

                  <h3 className="mt-6 text-lg font-black text-[#102b46]">
                    {benefit.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20 sm:px-8 lg:pb-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-[#102b46] px-7 py-14 text-center sm:px-14 sm:py-20">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-teal-500/10 blur-3xl" />

          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500 text-white">
              <Users size={27} />
            </div>

            <h2 className="mt-7 text-3xl font-black text-white sm:text-4xl">
              Let's Plan Your Next Journey
            </h2>

            <p className="mt-5 text-sm leading-7 text-blue-100/60 sm:text-base">
              Have a destination in mind? Connect with Keshri Travels
              and let us help you explore your travel options.
            </p>

            <div className="mt-9 flex justify-center">
              <WhatsAppButton
                message="Hello Keshri Travels! I visited your About Us page and would like to discuss my travel plans."
                className="inline-flex items-center gap-3 rounded-xl bg-teal-600 px-7 py-4 text-sm font-bold text-white transition hover:-translate-y-1 hover:bg-teal-700 hover:shadow-lg"
              >
                <MessageCircle size={19} />
                Start a Conversation
                <ArrowRight size={18} />
              </WhatsAppButton>
            </div>
          </div>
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

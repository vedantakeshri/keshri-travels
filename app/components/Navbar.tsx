
"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageCircle, Menu, X } from "lucide-react";
import WhatsAppButton from "../components/WhatsAppButton";

const PHONE = "919430557450";

export default function Navbar() {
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

        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-3"
          onClick={() => setMenuOpen(false)}
        >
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

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-7 lg:flex">
          {links.map(([label, href]) => (
            <a
              key={label}
              href={href}
              className="text-sm font-semibold text-slate-600 transition-colors duration-300 hover:text-teal-600"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-4 lg:flex">
          <a
            href={`tel:+${PHONE}`}
            className="text-sm font-bold text-[#102b46] transition hover:text-teal-600"
          >
            +91 94305 57450
          </a>

          <WhatsAppButton
            message="Hello Keshri Travels! I would like to enquire about your travel services."
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-700 hover:shadow-lg hover:shadow-teal-600/20"
          >
            <MessageCircle size={17} />
            WhatsApp
          </WhatsAppButton>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          className="rounded-xl border border-slate-200 p-2.5 text-[#102b46] transition hover:bg-slate-50 lg:hidden"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Navigation */}
      <div
        className={`grid overflow-hidden transition-all duration-300 ease-in-out lg:hidden ${
          menuOpen
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0">
          <nav className="border-t border-slate-100 bg-white px-5 py-4">
            {links.map(([label, href]) => (
              <a
                key={label}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="block border-b border-slate-100 py-3 text-sm font-semibold text-[#102b46] transition-colors hover:text-teal-600"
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

            <div className="mt-4">
              <WhatsAppButton
                message="Hello Keshri Travels! I would like to enquire about your travel services."
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-700"
              >
                <MessageCircle size={18} />
                Chat on WhatsApp
              </WhatsAppButton>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}

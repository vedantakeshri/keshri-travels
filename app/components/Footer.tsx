
import { MapPin, Phone, MessageCircle } from "lucide-react";

const PHONE = "919430557450";
const WHATSAPP = `https://wa.me/${PHONE}`;

export default function Footer() {
  const quickLinks = [
    ["Home", "#home"],
    ["Destinations", "#destinations"],
    ["Packages", "#packages"],
    ["About Us", "#about"],
    ["Contact", "#contact"],
  ];

  return (
    <footer className="bg-[#0b2035] px-5 py-16 text-white sm:px-8">
      <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-4">

        {/* Brand */}
        <div className="md:col-span-2">
          <h2 className="text-2xl font-black tracking-tight">
            KESHRI <span className="text-teal-400">TRAVELS</span>
          </h2>

          <p className="mt-5 max-w-sm text-sm leading-7 text-blue-100/60">
            Discover new destinations, explore holiday packages and
            get travel assistance with Keshri Travels, Danapur Cantt, Patna.
          </p>

          {/* Social Links */}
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

        {/* Quick Links */}
        <div>
          <h3 className="font-bold">Quick Links</h3>

          <div className="mt-5 grid gap-4 text-sm text-blue-100/60">
            {quickLinks.map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="w-fit transition-colors duration-300 hover:translate-x-1 hover:text-teal-400"
              >
                {label}
              </a>
            ))}
          </div>
        </div>

        {/* Contact */}
        <div>
          <h3 className="font-bold">Contact Us</h3>

          <div className="mt-5 space-y-5 text-sm text-blue-100/60">

            <p className="flex items-start gap-3">
              <MapPin
                size={18}
                className="shrink-0 text-teal-400"
              />
              <span>Danapur Cantt, Patna, Bihar, India</span>
            </p>

            <a
              href={`tel:+${PHONE}`}
              className="flex items-center gap-3 transition hover:text-white"
            >
              <Phone size={18} className="shrink-0 text-teal-400" />
              +91 94305 57450
            </a>

            <a
              href={WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 transition hover:text-white"
            >
              <MessageCircle
                size={18}
                className="shrink-0 text-teal-400"
              />
              WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="mx-auto mt-14 max-w-7xl border-t border-white/10 pt-7">

        <p className="text-xs leading-6 text-blue-100/40">
          All travel packages are indicative and subject to availability,
          confirmation and applicable terms. Final pricing and itinerary
          will be shared after enquiry. Keshri Travels is not a bank,
          government portal or investment adviser.
        </p>

        <div className="mt-5 flex flex-col justify-between gap-3 text-xs text-blue-100/40 sm:flex-row">
          <p>© 2026 Keshri Travels. All rights reserved.</p>
          <p>Made with care for your journeys.</p>
        </div>
      </div>
    </footer>
  );
}

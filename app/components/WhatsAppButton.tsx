
import type { ReactNode } from "react";

const PHONE = "919430557450";
const WHATSAPP = `https://wa.me/${PHONE}`;

interface WhatsAppButtonProps {
  children: ReactNode;
  message: string;
  className?: string;
}

export default function WhatsAppButton({
  children,
  message,
  className = "",
}: WhatsAppButtonProps) {
  const whatsappUrl = `${WHATSAPP}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact Keshri Travels on WhatsApp"
      className={className}
    >
      {children}
    </a>
  );
}

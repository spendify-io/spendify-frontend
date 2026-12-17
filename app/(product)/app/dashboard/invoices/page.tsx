import type { Metadata } from "next";
import { FeatureHero } from "@/components/feature-hero";

export const metadata: Metadata = { title: "Invoices" };

export default function InvoicesPage() {
  return (
    <FeatureHero
      image={{ src: "/assets/invoice.png", width: 640, height: 530, alt: "" }}
      title="Easy Invoicing & Payments"
      description="Impress your clients with amazing invoices. Easily manage recurring invoices. Get paid faster with online payments. Schedule when to send your invoices."
      action="New invoice"
      note="Invoicing is on its way."
    />
  );
}

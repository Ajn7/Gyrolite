import type { Metadata } from "next";
import { ContactView } from "./ContactView";

export const metadata: Metadata = {
  title: "Contact | Gyrolite",
  description:
    "Reach the Gyrolite studio — email support, common answers, and a quick way to send us a message.",
};

export default function ContactPage() {
  const email = process.env.GYROLITE_SUPPORT_EMAIL ?? null;
  return <ContactView email={email} />;
}

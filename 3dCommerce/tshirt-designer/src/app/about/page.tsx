import type { Metadata } from "next";
import { AboutView } from "./AboutView";

export const metadata: Metadata = {
  title: "About the studio | Gyrolite",
  description:
    "Gyrolite is a browser-based 3D apparel studio — design an Oversized Tee front and back, preview it live in 3D, and order print-ready.",
};

export default function AboutPage() {
  return <AboutView />;
}

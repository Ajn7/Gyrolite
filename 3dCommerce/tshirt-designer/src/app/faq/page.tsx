import type { Metadata } from "next";
import { FaqView } from "./FaqView";

export const metadata: Metadata = {
  title: "Studio FAQ | Gyrolite",
  description:
    "Answers about designing, files and print, orders and delivery, and your Gyrolite account.",
};

export default function FaqPage() {
  return <FaqView />;
}

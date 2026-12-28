import Link from "next/link";
export const metadata={title:"Studio FAQ | Gyrolite"};
export default function FAQ(){return <main className="mx-auto max-w-2xl px-6 py-16"><Link href="/">Gyrolite</Link><h1 className="my-6 text-4xl font-bold">Studio FAQ</h1>{[
 ["Where are my designs saved?","Guest designs stay in the browser where you saved them. Use My account to select a design and copy it into your verified account."],
 ["Which parts can I print?","Place artwork inside the dashed rectangle on the front or back. Rotate the shirt to inspect the sides."],
 ["Which files can I use?","PNG, JPEG and WebP originals can be validated for checkout. SVG is available for local editing. Keep your original file for print resolution checks."],
 ["How do I track an order?","Open My account and find the order. After dispatch, its timeline shows the courier, tracking number and link."]
 ].map(([q,a])=><details className="border-t py-4" key={q}><summary className="font-semibold">{q}</summary><p className="mt-2">{a}</p></details>)}<Link className="underline" href="/account">My account</Link></main>;}

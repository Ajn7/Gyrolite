import Link from "next/link";
export const metadata={title:"About the studio | Gyrolite"};
export default function About(){return <main className="mx-auto max-w-2xl px-6 py-16"><Link href="/">Gyrolite</Link><h1 className="my-6 text-4xl font-bold">About the studio</h1><p>Design an Oversized Tee on the front and back. Choose a fabric colour, upload your artwork, add text, and rotate the garment to inspect the placement.</p><nav className="my-6 flex gap-5 underline"><Link href="/configurator">Open the studio</Link><Link href="/faq">Studio FAQ</Link></nav></main>;}

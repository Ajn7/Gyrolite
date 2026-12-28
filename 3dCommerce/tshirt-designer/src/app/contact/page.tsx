import Link from "next/link";
export const metadata={title:"Contact | Gyrolite"};
export default function Contact(){const email=process.env.GYROLITE_SUPPORT_EMAIL;return <main className="mx-auto max-w-2xl px-6 py-16"><Link href="/">Gyrolite</Link><h1 className="my-6 text-4xl font-bold">Contact</h1>{email?<a href={"mailto:"+email}>{email}</a>:<p>Support contact details are pending for this local studio.</p>}<p className="mt-5"><Link className="underline" href="/faq">Studio FAQ</Link></p></main>;}

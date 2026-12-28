import "@gyrolite/contracts/commerce.css";
export const metadata = { title: "Gyrolite | Order desk" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

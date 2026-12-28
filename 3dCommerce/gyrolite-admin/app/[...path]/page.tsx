import { notFound } from "next/navigation";
import { Commerce } from "@gyrolite/contracts/Commerce";
export default function DeskPage({ params }: { params: { path: string[] } }) {
  const [section, detail] = params.path;
  if (section === "settings" && detail === "security")
    return <Commerce admin section="security" />;
  if (
    !["orders", "transactions", "reports", "coupons", "login"].includes(section)
  )
    notFound();
  if (section === "orders" && detail && !/^[0-9a-f-]{36}$/i.test(detail))
    notFound();
  return (
    <Commerce
      admin
      section={section === "login" ? "overview" : section}
      detail={section === "orders" ? detail : undefined}
    />
  );
}

"use client";
import { useCallback, useEffect, useState } from "react";
import {
  AccountFields,
  Btn,
  Coupons,
  type Profile,
  type Address,
} from "./AccountFields";
import { AdminDashboard } from "./AdminDashboard";
import type { FormEvent, ReactNode } from "react";

type Quote = {
  total: number;
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  currency: string;
  fixture: boolean;
};
type Order = {
  address: string;
  billing_address: string;
  contact_email: string | null;
  contact_phone: string | null;
  line_details: {
    line: string;
    name: string;
    size: string;
    colour: string;
    quantity: number;
  }[];
  payment_attempts: {
    reference: string;
    status: string;
    amount: number;
    currency: string;
  }[];
  id: string;
  status: string;
  totals: Quote;
  invoice_number: number | null;
  courier: string | null;
  tracking: string | null;
  tracking_url: string | null;
  version: number;
  order_history: { status: string; created_at: string }[];
};
type CartLine = {
  id: string;
  quantity: number;
  revision_id: string;
  revisions: { name: string; size: string; shirtColor: string };
};
type State = {
  overview?: {
    customers: number;
    orders: number;
    awaiting: number;
    paid: number;
    delivered: number;
    failedAttempts: number;
    grossByCurrency: Record<string, number>;
  };
  revisions?: {
    id: string;
    source_id: string;
    version: number;
    name: string;
  }[];
  profile?: Profile;
  addresses?: Address[];
  codes?: string[];
  user?: string | null;
  orders?: Order[];
  cart?: CartLine[];
  mfa?: boolean;
  factor?: string;
};
export async function call(
  action?: string,
  fields: Record<string, unknown> = {},
) {
  const res = await fetch(
    "/api/commerce",
    action
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...fields }),
        }
      : { cache: "no-store" },
  );
  const value = await res.json();
  if (!res.ok) throw new Error(value.error || "Request failed");
  return value;
}
const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
    n / 100,
  );
export function Commerce({
  admin = false,
  children,
  section = "overview",
  detail,
}: {
  admin?: boolean;
  children?: ReactNode;
  section?: string;
  detail?: string;
}) {
  const [page, setPage] = useState(0);
  const [state, setState] = useState<State>({});
  const [message, setMessage] = useState("");
  const [sameAddress, setSameAddress] = useState(true);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const act = { pending, done };
  const [quote, setQuote] = useState<Quote | null>(null);
  const [key, setKey] = useState("");
  const [files, setFiles] = useState<
    Record<string, { id: string; label: string }[]>
  >({});
  const [qr, setQr] = useState("");
  const [factor, setFactor] = useState("");
  const refresh = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (detail) params.set("order", detail);
      const res = await fetch("/api/commerce?" + params, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || "Service unavailable");
      setState(data);
    } catch (e) {
      setState({});
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [detail, page]);
  useEffect(() => {
    void refresh();
    setError(new URLSearchParams(location.search).get("authError") ?? "");
    const tick = () => {
      if (!document.hidden) void refresh();
    };
    const timer = setInterval(tick, 12000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, [refresh]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const action = (
      (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement
    )?.value;
    if (!action || busy) return;
    setError("");
    setMessage("");
    setBusy(true);
    setPending(action);
    setDone(null);
    try {
      const result = await call(action, {
        ...data,
        operation:crypto.randomUUID(),
        quote,
        key,
        factor: factor || state.factor,
        version: Number(data.version),
        quantity: Number(data.quantity),
      });
      if (result.checkout) {
        const global = window as unknown as {
          Razorpay?: new (options: Record<string, unknown>) => {
            open: () => void;
          };
        };
        if (!global.Razorpay)
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve();
            script.onerror = () =>
              reject(Error("Payment checkout could not load"));
            document.head.appendChild(script);
          });
        new global.Razorpay!({
          ...result.checkout,
          name: "Gyrolite test checkout",
          handler: () => {
            setMessage("Payment submitted. Waiting for provider confirmation.");
            void refresh();
          },
        }).open();
      }
      if (result.xlsx) {
        const bytes = Uint8Array.from(atob(result.xlsx), (c) =>
          c.charCodeAt(0),
        );
        const url = URL.createObjectURL(new Blob([bytes]));
        const a = document.createElement("a");
        a.href = url;
        a.download = "gyrolite-report.xlsx";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      if (result.csv) {
        const url = URL.createObjectURL(
          new Blob([result.csv], { type: "text/csv" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = "gyrolite-orders.csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      if (result.url) {
        location.assign(result.url);
        return;
      }
      if (result.files)
        setFiles((prev) => ({ ...prev, [String(data.order)]: result.files }));
      if (result.qr) {
        setQr(result.qr);
        setFactor(result.factor);
      }
      if (action === "quote") {
        setQuote(result.result);
        setKey(crypto.randomUUID());
      }
      if (["order", "cart", "logout"].includes(action)) setQuote(null);
      setMessage(
        result.notice ||
          (
            {
              order: "Order created. Complete payment below.",
              share:"Delivery queued.", correct:"Shipment corrected.",dispatch: "Shipment recorded.",
              cart: "Cart updated.",
            } as Record<string, string>
          )[action] ||
          "",
      );
      await refresh();
      // Flash a success tick on the button that just completed in place.
      setDone(action);
      window.setTimeout(
        () => setDone((d) => (d === action ? null : d)),
        1900,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setPending(null);
    }
  }
  return (
    <main className="commerce" aria-busy={busy}>
      <header>
        <a href={admin ? "/" : "/designs"}>
          {admin ? "GYROLITe / Backoffice" : "My designs"}
        </a>
        <h1>{admin ? "Order desk" : "My account"}</h1>
      </header>
      {admin && state.user && !state.mfa && (
        <nav aria-label="Backoffice" className="desk-nav">
          {[
            ["/", "Overview"],
            ["/orders", "Orders"],
            ["/transactions", "Transactions"],
            ["/coupons", "Coupons"],
            ["/reports", "Reports"],
            ["/settings/security", "Security"],
          ].map(([path, label]) => (
            <a key={path} href={path}>
              {label}
            </a>
          ))}
        </nav>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {loading ? (
        <p>Connecting...</p>
      ) : !state.user ? (
        <form onSubmit={submit}>
          <h2>{admin ? "Administrator sign in" : "Customer sign in"}</h2>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
            />
          </label>
          <Btn action="login" {...act}>
            Sign in
          </Btn>
          {!admin && (
            <>
              <Btn action="register" {...act}>
                Create account
              </Btn>
              <Btn action="recover" {...act}>
                Reset password
              </Btn>
              <Btn action="resend" {...act}>
                Resend verification
              </Btn>
              <Btn action="google" {...act} formNoValidate>
                Continue with Google
              </Btn>
            </>
          )}
          <Btn action="logout" {...act} formNoValidate>
            Clear session
          </Btn>
        </form>
      ) : (
        <>
          <form onSubmit={submit}>
            <span>{state.user}</span>{" "}
            <Btn action="logout" {...act}>
              Sign out
            </Btn>
          </form>
          {state.mfa ? (
            <form onSubmit={submit}>
              <h2>Authenticator verification</h2>
              {!state.factor && !factor && (
                <Btn action="enroll" {...act}>
                  Set up authenticator
                </Btn>
              )}
              {qr && (
                <img
                  src={qr}
                  alt="Scan with your authenticator"
                  width="180"
                  height="180"
                />
              )}
              {(factor || state.factor) && (
                <>
                  <label>
                    Six-digit code
                    <input name="code" pattern="[0-9]{6}" required />
                  </label>
                  <Btn action="verify" {...act}>
                    Verify
                  </Btn>
                </>
              )}
            </form>
          ) : (
            <>
              {(!admin || section === "security") && (
                <details>
                  <summary>Change password</summary>
                  <form onSubmit={submit}>
                    {admin && (
                      <>
                        <label>
                          Current password
                          <input
                            name="current"
                            type="password"
                            autoComplete="current-password"
                            required
                          />
                        </label>
                      </>
                    )}
                    <label>
                      New password
                      <input
                        type="password"
                        name="password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                      />
                    </label>
                    <Btn action="password" {...act}>
                      Update password
                    </Btn>
                  </form>
                </details>
              )}
              {admin ? (
                ["coupons", "reports"].includes(section) ? (
                  <Coupons
                    submit={submit}
                    codes={state.codes ?? []}
                    section={section}
                    {...act}
                  />
                ) : null
              ) : (
                <AccountFields
                  submit={submit}
                  profile={state.profile}
                  addresses={state.addresses ?? []}
                  {...act}
                />
              )}
              {!admin && (
                <>
                  <section>
                    <h2>Add a saved design</h2>
                    {children}
                    {!!state.revisions?.length && (
                      <>
                        <h3>Account designs</h3>
                        <ul>
                          {state.revisions
                            .filter(
                              (r, i, all) =>
                                all.findIndex(
                                  (v) => v.source_id === r.source_id,
                                ) === i,
                            )
                            .map((r) => (
                              <li key={r.id}>
                                <a href={"/configurator?revision=" + r.id}>
                                  {r.name} (revision {r.version})
                                </a>
                              </li>
                            ))}
                        </ul>
                      </>
                    )}
                  </section>
                  <section>
                    <h2>Cart</h2>
                    {!state.cart?.length && <p>Your cart is empty.</p>}
                    {state.cart?.map((line) => (
                      <form key={line.id} onSubmit={submit}>
                        <a
                          href={
                            "/configurator?revision=" +
                            line.revision_id +
                            "&line=" +
                            line.id
                          }
                        >
                          {line.revisions.name}
                        </a>{" "}
                        &middot; {line.revisions.size} &middot;{" "}
                        {line.revisions.shirtColor}
                        <input type="hidden" name="line" value={line.id} />
                        <input
                          type="hidden"
                          name="revision"
                          value={line.revision_id}
                        />
                        <label>
                          Quantity (0 removes the line)
                          <input
                            name="quantity"
                            type="number"
                            min={0}
                            max={99}
                            defaultValue={line.quantity}
                            required
                          />
                        </label>
                        <Btn action="cart" {...act}>
                          Update line
                        </Btn>
                      </form>
                    ))}
                  </section>
                  {!!state.cart?.length && (
                    <section>
                      <h2>Checkout</h2>
                      <form onSubmit={submit} onChange={() => setQuote(null)}>
                        <label>
                          Delivery zone
                          <input name="zone" defaultValue="LOCAL" required />
                        </label>
                        <label>
                          Coupon
                          <input name="code" placeholder="STUDIO10" />
                        </label>
                        <label>
                          Delivery address
                          <textarea
                            name="address"
                            defaultValue={
                              state.addresses?.find((a) => a.is_default)
                                ?.address
                            }
                            required
                            minLength={5}
                          />
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={sameAddress}
                            onChange={(e) => setSameAddress(e.target.checked)}
                          />{" "}
                          Billing address is the same as delivery
                        </label>
                        {!sameAddress && (
                          <label>
                            Billing address
                            <textarea name="billing" required minLength={5} />
                          </label>
                        )}
                        <Btn action="quote" {...act}>
                          Review total
                        </Btn>
                        {quote && (
                          <>
                            <dl>
                              {(
                                [
                                  "subtotal",
                                  "discount",
                                  "shipping",
                                  "tax",
                                  "total",
                                ] as const
                              ).map((k) => (
                                <div key={k}>
                                  <dt>{k}</dt>
                                  <dd>{money(quote[k], quote.currency)}</dd>
                                </div>
                              ))}
                            </dl>
                            {quote.fixture && (
                              <p>
                                Development prices &middot; simulated payment
                              </p>
                            )}
                            <Btn action="order" {...act}>
                              Place order
                            </Btn>
                          </>
                        )}
                      </form>
                    </section>
                  )}
                </>
              )}
              {admin && section === "overview" && state.overview && (
                <AdminDashboard
                  overview={state.overview}
                  orders={state.orders ?? []}
                />
              )}
              {(!admin ||
                ["orders", "transactions"].includes(section)) && (
                <section>
                  <h2>
                    {section === "transactions" ? "Transactions" : "Orders"}
                  </h2>
                  {admin && (
                    <label>
                      Find by order reference, payment reference or status
                      <input
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                      />
                    </label>
                  )}
                  {!state.orders?.length && <p>No orders yet.</p>}
                  {state.orders
                    ?.filter((o) =>
                      [
                        o.id,
                        o.status,
                        o.contact_email,
                        o.contact_phone,
                        ...(o.payment_attempts ?? []).map((a) => a.reference),
                      ]
                        .join(" ")
                        .toLowerCase()
                        .includes(filter.toLowerCase()),
                    )
                    .map((o) => (
                      <article key={o.id}>
                        <h3>
                          {admin ? (
                            <a href={"/orders/" + o.id}>
                              Order {o.id.slice(0, 8)}
                            </a>
                          ) : (
                            "Order " + o.id.slice(0, 8)
                          )}
                        </h3>
                        <p>
                          {o.status} &middot;{" "}
                          {money(o.totals.total, o.totals.currency)}
                        </p>
                        <details>
                          <summary>Items and delivery details</summary>
                          <p>{o.contact_email || (o.contact_phone && "+" + o.contact_phone.replace(/^\+/, ""))}</p>
                          <p>Deliver to {o.address}</p>
                          <p>Bill to {o.billing_address}</p>
                          {o.line_details?.map((item) => (
                            <p key={item.line}>
                              {item.quantity} &middot; {item.name} &middot;{" "}
                              {item.size} &middot; {item.colour}
                            </p>
                          ))}
                        </details>
                        <ol>
                          {o.order_history
                            .slice()
                            .sort((a, b) =>
                              a.created_at.localeCompare(b.created_at),
                            )
                            .map((h) => (
                              <li key={h.created_at + h.status}>
                                {h.status} &middot;{" "}
                                {new Date(h.created_at).toLocaleString()}
                              </li>
                            ))}
                        </ol>
                        {o.payment_attempts?.map((attempt) => (
                          <p key={attempt.reference}>
                            Payment {attempt.status} &middot;{" "}
                            {money(attempt.amount, attempt.currency)} &middot;{" "}
                            {attempt.reference}
                          </p>
                        ))}
                        {o.invoice_number && <p>Invoice #{o.invoice_number}</p>}
                        {o.invoice_number && (
                          <form onSubmit={submit}>
                            <input type="hidden" name="order" value={o.id} />
                            <Btn action="files" {...act}>
                              Available files
                            </Btn>
                          </form>
                        )}
                        {o.invoice_number&&<details><summary>Share order update</summary><form onSubmit={submit}>
                        <input type="hidden" name="order" value={o.id}/><label>Document or update<select name="kind"><option value="invoice">Invoice</option>{admin&&o.tracking&&<option value="dispatch">Shipment</option>}</select></label>
                        <label>Delivery channel<select name="channel"><option value="email">Email</option><option value="whatsapp">WhatsApp with consent</option></select></label><Btn action="share" {...act}>Send update</Btn>
                        </form></details>}
                        {files[o.id]?.length === 0 && (
                          <p>Preparing files. Check again shortly.</p>
                        )}
                        {files[o.id]?.map((f) => (
                          <form key={f.id} onSubmit={submit}>
                            <input type="hidden" name="file" value={f.id} />
                            <Btn action="download" {...act}>
                              Download {f.label}
                            </Btn>
                          </form>
                        ))}
                        {o.courier && (
                          <p>
                            {o.courier} &middot; {o.tracking} &middot;{" "}
                            <a
                              href={o.tracking_url!}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Track shipment
                            </a>
                          </p>
                        )}
                        {!admin &&
                          o.status === "Awaiting payment" &&
                          o.totals.fixture && (
                            <form onSubmit={submit}>
                              <input name="order" type="hidden" value={o.id} />
                              <Btn action="sandbox-checkout" {...act}>
                                Open gateway test checkout
                              </Btn>
                              <Btn action="fixture-payment" {...act}>
                                Simulate successful payment
                              </Btn>
                              <Btn action="fixture-decline" {...act}>
                                Simulate failed payment
                              </Btn>
                            </form>
                          )}
                        {admin &&
                          ["Confirmed", "Shipped"].includes(o.status) && (
                            <form onSubmit={submit}>
                              <input type="hidden" name="order" value={o.id} />
                              <input
                                type="hidden"
                                name="version"
                                value={o.version}
                              />
                              <input
                                type="hidden"
                                name="next"
                                value={
                                  o.status === "Confirmed"
                                    ? "Processing"
                                    : "Delivered"
                                }
                              />
                              <Btn action="advance" {...act}>
                                {o.status === "Confirmed"
                                  ? "Start processing"
                                  : "Mark delivered"}
                              </Btn>
                            </form>
                          )}
                        {admin &&
                          ["Confirmed", "Processing","Shipped"].includes(o.status) && (
                            <form onSubmit={submit}>
                              <input name="order" type="hidden" value={o.id} />
                              <input
                                name="version"
                                type="hidden"
                                value={o.version}
                              />
                              <label>
                                Courier
                                <input name="courier" required />
                              </label>
                              <label>
                                Tracking number
                                <input name="tracking" required />
                              </label>
                              <label>
                                Tracking URL
                                <input name="url" type="url" required />
                              </label>
                              <Btn action={o.status === "Shipped" ? "correct" : "dispatch"} {...act}>{o.status === "Shipped" ? "Correct shipment" : "Dispatch order"}</Btn>
                            </form>
                          )}
                      </article>
                    ))}
                  {!detail && (
                    <div>
                      <button
                        disabled={page === 0}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        Previous
                      </button>
                      <button
                        disabled={(state.orders?.length ?? 0) < 25}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}

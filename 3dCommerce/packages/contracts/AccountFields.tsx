"use client";
import type { FormEventHandler, ReactNode } from "react";

/** Action state shared by every commerce button. */
export interface ActionState {
  /** The action value currently in flight, or null. */
  pending?: string | null;
  /** The action value that just succeeded (flashes a tick), or null. */
  done?: string | null;
}

/**
 * A submit button that reflects the shared action lifecycle: it shows a spinner
 * while its own `action` is running, a tick just after it succeeds, and is
 * disabled whenever any action is in flight. The visible label never changes,
 * so the accessible name stays stable.
 */
export function Btn({
  action,
  children,
  pending = null,
  done = null,
  formNoValidate,
}: {
  action: string;
  children: ReactNode;
  formNoValidate?: boolean;
} & ActionState) {
  const loading = pending === action;
  const success = !loading && done === action;
  return (
    <button
      value={action}
      disabled={pending !== null && pending !== undefined}
      formNoValidate={formNoValidate}
      data-loading={loading || undefined}
      data-done={success || undefined}
      aria-busy={loading || undefined}
    >
      {loading && <span className="btn-spin" aria-hidden />}
      {success && (
        <span className="btn-check" aria-hidden>
          ✓
        </span>
      )}
      {children}
    </button>
  );
}

export type Address = {
  id: string;
  label: string;
  address: string;
  is_default: boolean;
};
export type Profile = {
  display_name: string;
  whatsapp: string;
  opted_in_at?: string;
};
export function AccountFields({
  addresses,
  profile,
  submit,
  pending,
  done,
}: {
  addresses: Address[];
  profile?: Profile;
  submit: FormEventHandler<HTMLFormElement>;
} & ActionState) {
  return (
    <details>
      <summary>Profile, addresses and message preferences</summary>
      <form onSubmit={submit} key={profile?.display_name}>
        <label>
          Display name
          <input
            name="display_name"
            defaultValue={profile?.display_name}
            required
            maxLength={120}
          />
        </label>
        <label>
          WhatsApp number
          <input name="whatsapp" type="tel" defaultValue={profile?.whatsapp} />
        </label>
        <label>
          <input
            type="checkbox"
            name="consent"
            defaultChecked={!!profile?.opted_in_at}
          />{" "}
          I agree to WhatsApp updates about my orders
        </label>
        <Btn action="profile" pending={pending} done={done}>
          Save preferences
        </Btn>
      </form>
      {[
        ...addresses,
        { id: "", label: "", address: "", is_default: false },
      ].map((a) => (
        <form key={a.id} onSubmit={submit}>
          <h3>{a.id ? a.label : "New address"}</h3>
          <input type="hidden" name="target" value={a.id} />
          <label>
            Label
            <input name="label" defaultValue={a.label} required />
          </label>
          <label>
            Address
            <textarea
              name="address"
              defaultValue={a.address}
              required
              minLength={5}
            />
          </label>
          <label>
            <input
              name="default"
              type="checkbox"
              defaultChecked={a.is_default}
            />{" "}
            Default delivery address
          </label>
          <Btn action="address" pending={pending} done={done}>
            Save address
          </Btn>
          {a.id && (
            <Btn
              action="remove-address"
              pending={pending}
              done={done}
              formNoValidate
            >
              Remove address
            </Btn>
          )}
        </form>
      ))}
    </details>
  );
}
export function Coupons({
  submit,
  codes,
  section,
  pending,
  done,
}: {
  submit: FormEventHandler<HTMLFormElement>;
  codes: string[];
  section: string;
} & ActionState) {
  return (
    <details open={section !== "overview"}>
      <summary>Coupons and reporting</summary>
      {section !== "reports" && (
        <>
          <p>{codes.join(", ") || "No coupons"}</p>
          <form onSubmit={submit}>
            <label>
              Coupon code
              <input name="code" required />
            </label>
            <label>
              Discount percentage
              <input name="percent" type="number" min={1} max={100} required />
            </label>
            <label>
              Fixed discount in minor units (overrides percentage)
              <input name="fixed" type="number" min={1} />
            </label>
            <label>
              Uses per customer
              <input name="customerLimit" type="number" min={1} />
            </label>
            <label>
              Maximum discount in minor units
              <input name="cap" type="number" min={1} required />
            </label>
            <label>
              Minimum merchandise subtotal in minor units
              <input
                name="minimum"
                type="number"
                min={0}
                defaultValue={0}
                required
              />
            </label>
            <label>
              Maximum uses
              <input name="capacity" type="number" min={1} required />
            </label>
            <label>
              Starts
              <input type="datetime-local" name="starts" required />
            </label>
            <label>
              Ends
              <input type="datetime-local" name="ends" required />
            </label>
            <label>
              <input type="checkbox" name="enabled" defaultChecked /> Enabled
            </label>
            <Btn action="coupon" pending={pending} done={done}>
              Save coupon
            </Btn>
          </form>
        </>
      )}
      {section !== "coupons" && (
        <form onSubmit={submit}>
          <label>
            From (inclusive)
            <input type="date" name="from" required />
          </label>
          <label>
            Until (exclusive)
            <input type="date" name="until" required />
          </label>
          <label>
            Report
            <select name="kind">
              <option value="orders">Orders</option>
              <option value="sales">Paid sales</option>
              <option value="payments">Payment attempts</option>
              <option value="coupons">Coupon savings</option>
            </select>
          </label>
          <Btn action="report" pending={pending} done={done}>
            Download CSV
          </Btn>
          <Btn action="workbook" pending={pending} done={done}>
            Download XLSX
          </Btn>
        </form>
      )}
    </details>
  );
}

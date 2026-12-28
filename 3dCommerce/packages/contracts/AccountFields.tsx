"use client";
import type { FormEventHandler } from "react";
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
}: {
  addresses: Address[];
  profile?: Profile;
  submit: FormEventHandler<HTMLFormElement>;
}) {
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
        <button value="profile">Save preferences</button>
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
          <button value="address">Save address</button>
          {a.id && (
            <button value="remove-address" formNoValidate>
              Remove address
            </button>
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
}: {
  submit: FormEventHandler<HTMLFormElement>;
  codes: string[];
  section: string;
}) {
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
            <button value="coupon">Save coupon</button>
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
          <button value="report">Download CSV</button>
          <button value="workbook">Download XLSX</button>
        </form>
      )}
    </details>
  );
}

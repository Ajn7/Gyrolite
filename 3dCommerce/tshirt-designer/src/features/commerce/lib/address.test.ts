import { describe, expect, it } from "vitest";
import { formatAddress, validateAddress, type AddressForm } from "./address";

const EMPTY: AddressForm = {
  name: "",
  mobile: "",
  pincode: "",
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  state: "",
  tag: "Home",
};

const VALID: AddressForm = {
  name: "Asha K",
  mobile: "98765 43210",
  pincode: "682016",
  line1: "Flat 4B, Rose Apartments",
  line2: "MG Road",
  landmark: "Near Metro",
  city: "Kochi",
  state: "Kerala",
  tag: "Home",
};

describe("validateAddress", () => {
  it("should_flag_every_required_field_when_form_is_empty", () => {
    const form = EMPTY;

    const errors = validateAddress(form);

    expect(Object.keys(errors).sort()).toEqual([
      "city",
      "line1",
      "line2",
      "mobile",
      "name",
      "pincode",
      "state",
    ]);
  });

  it("should_flag_pincode_when_it_starts_with_zero", () => {
    const form = { ...VALID, pincode: "012345" };

    const errors = validateAddress(form);

    expect(errors).toEqual({ pincode: "Enter a valid 6-digit pincode" });
  });

  it("should_flag_mobile_when_it_is_not_an_indian_mobile_number", () => {
    const form = { ...VALID, mobile: "12345" };

    const errors = validateAddress(form);

    expect(errors).toEqual({ mobile: "Enter a valid 10-digit mobile number" });
  });

  it("should_return_no_errors_when_every_field_is_valid", () => {
    const form = VALID;

    const errors = validateAddress(form);

    expect(errors).toEqual({});
  });
});

describe("formatAddress", () => {
  it("should_produce_a_printable_label_when_address_is_valid", () => {
    const form = VALID;

    const text = formatAddress(form);

    expect(text).toBe(
      "Asha K\nFlat 4B, Rose Apartments\nMG Road, Near Metro\nKochi, Kerala 682016\nMobile: +919876543210",
    );
  });
});

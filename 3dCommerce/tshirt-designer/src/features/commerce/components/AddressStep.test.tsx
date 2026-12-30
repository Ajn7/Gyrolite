import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddressStep } from "./AddressStep";
import type { AddressClient, SavedAddress } from "../client";

const HOME: SavedAddress = {
  id: "a1",
  label: "Home",
  address:
    "Asha K\nFlat 4B, Rose Apartments\nMG Road\nKochi, Kerala 682016\nMobile: +919876543210",
  is_default: true,
};
const WORK: SavedAddress = {
  id: "a2",
  label: "Work",
  address:
    "Asha K\nInfopark Phase 1\nKakkanad\nKochi, Kerala 682042\nMobile: +919876543210",
  is_default: false,
};

function fakeClient(saved: SavedAddress[] = [WORK, HOME]) {
  return {
    addresses: vi.fn<AddressClient["addresses"]>(async () => saved),
    saveAddress: vi.fn<AddressClient["saveAddress"]>(async (input) => ({
      id: "new",
      label: input.label,
      address: input.address,
      is_default: input.isDefault,
    })),
    removeAddress: vi.fn<AddressClient["removeAddress"]>(async () => {}),
  };
}

describe("AddressStep", () => {
  it("should_preselect_the_default_address_when_saved_addresses_load", async () => {
    const onSelect = vi.fn();
    render(<AddressStep client={fakeClient()} onSelect={onSelect} />);

    const home = await screen.findByRole("radio", { name: /Home/ });

    expect({
      checked: (home as HTMLInputElement).checked,
      selected: onSelect.mock.calls.at(-1)?.[0].id,
    }).toEqual({ checked: true, selected: "a1" });
  });

  it("should_show_field_errors_and_not_save_when_the_new_address_is_incomplete", async () => {
    const client = fakeClient([]);
    render(<AddressStep client={client} onSelect={() => {}} />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Add a new address" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Save address" }));

    expect({
      nameError: screen.getByText("Enter the full name").id,
      saves: client.saveAddress.mock.calls.length,
    }).toEqual({ nameError: "address-name-error", saves: 0 });
  });

  it("should_save_and_select_the_address_when_the_new_address_is_valid", async () => {
    const client = fakeClient([]);
    const onSelect = vi.fn();
    render(<AddressStep client={client} onSelect={onSelect} />);
    await userEvent.click(await screen.findByRole("button", { name: "Add a new address" }));

    await userEvent.type(screen.getByLabelText("Full name"), "Asha K");
    await userEvent.type(screen.getByLabelText("Mobile number"), "9876543210");
    await userEvent.type(screen.getByLabelText("Pincode"), "682016");
    await userEvent.type(screen.getByLabelText("Flat, house no., building"), "Flat 4B");
    await userEvent.type(screen.getByLabelText("Area, street, sector"), "MG Road");
    await userEvent.type(screen.getByLabelText("City"), "Kochi");
    await userEvent.selectOptions(screen.getByLabelText("State"), "Kerala");
    await userEvent.click(screen.getByRole("button", { name: "Save address" }));

    expect({
      saved: client.saveAddress.mock.calls[0]?.[0],
      selected: onSelect.mock.calls.at(-1)?.[0].id,
    }).toEqual({
      saved: {
        label: "Home",
        address: "Asha K\nFlat 4B\nMG Road\nKochi, Kerala 682016\nMobile: +919876543210",
        isDefault: false,
      },
      selected: "new",
    });
  });

  it("should_delete_the_address_and_select_the_next_one_when_the_selected_address_is_removed", async () => {
    const client = fakeClient();
    const onSelect = vi.fn();
    render(<AddressStep client={client} onSelect={onSelect} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Remove Home address" }));

    expect(client.removeAddress).toHaveBeenCalledWith("a1");
    expect(screen.queryByRole("radio", { name: /Home/ })).toBeNull();
    expect(onSelect.mock.calls.at(-1)?.[0]).toEqual(WORK);
  });

  it("should_clear_the_selection_when_the_last_address_is_removed", async () => {
    const client = fakeClient([HOME]);
    const onSelect = vi.fn();
    render(<AddressStep client={client} onSelect={onSelect} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Remove Home address" }));

    expect(onSelect).toHaveBeenLastCalledWith(null);
  });

  it("should_keep_the_address_and_explain_when_removal_fails", async () => {
    const client = fakeClient();
    client.removeAddress.mockRejectedValue(new Error("Address unavailable"));
    render(<AddressStep client={client} onSelect={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Remove Home address" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Couldn't remove this address. Address unavailable");
    expect(screen.getByRole("radio", { name: /Home/ })).toBeTruthy();
  });
});

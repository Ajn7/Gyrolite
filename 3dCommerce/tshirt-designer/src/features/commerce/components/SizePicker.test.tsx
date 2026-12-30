import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SizePicker } from "./SizePicker";

describe("SizePicker", () => {
  it("should_ask_for_a_size_and_not_add_when_none_is_chosen", async () => {
    const onAdd = vi.fn();
    render(<SizePicker onAdd={onAdd} />);

    await userEvent.click(screen.getByRole("button", { name: "Add to bag" }));

    expect({
      error: screen.getByRole("alert").textContent,
      added: onAdd.mock.calls.length,
    }).toEqual({ error: "Select a size", added: 0 });
  });

  it("should_add_the_chosen_size_when_a_size_is_selected", async () => {
    const onAdd = vi.fn();
    render(<SizePicker onAdd={onAdd} />);

    await userEvent.click(screen.getByRole("radio", { name: "L" }));
    await userEvent.click(screen.getByRole("button", { name: "Add to bag" }));

    expect(onAdd.mock.calls).toEqual([["L"]]);
  });
});

import type { createGuestBag } from "./guestBag";

export interface AddToBagDeps {
  setSize: (size: string) => void;
  project: () => { id: string; name: string; shirtColor: string; revision?: unknown };
  save: () => Promise<boolean>;
  addToServerCart: () => Promise<void>;
  bag: ReturnType<typeof createGuestBag>;
  navigate: (path: string) => void;
}

/** Studio "Add to bag": save the design in the chosen size, then bag it. */
export async function addDesignToBag(size: string, d: AddToBagDeps) {
  d.setSize(size);
  const project = d.project();
  // Designs opened from the account already live on the server.
  if (project.revision) return d.addToServerCart();
  if (!(await d.save())) return;
  d.bag.add({ designId: project.id, name: project.name, size, color: project.shirtColor });
  d.navigate("/bag");
}

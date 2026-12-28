"use client";
import { useEffect, useState } from "react";
import { prepareOrder } from "@/features/configurator/services/prepareOrder";
import { Commerce, call } from "@gyrolite/contracts/Commerce";
import { designRepository } from "@/features/configurator/services/LocalDesignRepository";
import type { DesignProject } from "@/features/configurator/types";
import "@gyrolite/contracts/commerce.css";
function LocalImport() {
  const [designs, setDesigns] = useState<DesignProject[]>([]);
  const [id, setId] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    designRepository
      .listDesigns()
      .then(setDesigns)
      .catch((e) => setNotice(e.message));
  }, []);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const design = await designRepository.loadDesign(id);
          if (!design) throw new Error("Choose a saved design");
          await call("import", { design: await prepareOrder(design) });
          setNotice("Design copied to your account and added to the cart.");
          window.dispatchEvent(new Event("focus"));
        } catch (e) {
          setNotice((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Design from this browser
        <select value={id} onChange={(e) => setId(e.target.value)} required>
          <option value="">Choose a design</option>
          {designs.map((d) => (
            <option value={d.id} key={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <button disabled={busy}>Copy design to account and add to cart</button>{" "}
      <a href="/configurator">Open studio</a>
      {notice && <p role="status">{notice}</p>}
    </form>
  );
}
export default function Account() {
  return (
    <Commerce>
      <LocalImport />
    </Commerce>
  );
}

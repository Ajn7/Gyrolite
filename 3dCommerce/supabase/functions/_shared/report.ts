import type { SupabaseClient } from "npm:@supabase/supabase-js@2.80.0";
export async function report(
  db: SupabaseClient,
  input: { kind: string; from: string; until: string; action: string },
) {
  const { kind, from, until } = input;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(from) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(until) ||
    from >= until
  )
    throw Error("Choose a UTC reporting period");
  const columns =
    kind === "payments"
      ? ["order", "date", "reference", "status", "amount", "currency"]
      : [
          "order",
          "date",
          "status",
          "coupon",
          "currency",
          "subtotal",
          "discount",
          "tax",
          "shipping",
          "total",
        ];
  const rows: (string | number)[][] = [columns];
  for (let offset = 0; ; offset += 250) {
    const { data, error } = await db.rpc("report_rows", {
      kind,
      first_day: from,
      until_day: until,
      page_offset: offset,
    });
    if (error) throw error;
    for (const row of data) rows.push(columns.map((key) => row[key] ?? ""));
    if (data.length < 250) break;
  }
  if (input.action === "workbook") {
    const { default: ExcelJS } = await import("npm:exceljs@4.4.0");
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet(kind);
    sheet.addRows(rows);
    const bytes = new Uint8Array(await book.xlsx.writeBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192)
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { xlsx: btoa(binary) };
  }
  function cell(value: string | number) {
    if (typeof value === "number") return String(value);
    const text = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  return { csv: rows.map((row) => row.map(cell).join(",")).join("\r\n") };
}

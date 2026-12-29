import { describe, expect, it } from "vitest";

import { chartPoints, formatValue, parseValue, rowIssues, toCsv, type Row } from "@/lib/vizora/data";

const row = (label: string, value: string): Row => ({ id: `${label}-${value}`, label, value });

describe("value validation", () => {
  it("accepts zero, negatives, decimals and thousands separators", () => {
    expect(parseValue("0")).toEqual({ ok: true, value: 0 });
    expect(parseValue("-3.5")).toEqual({ ok: true, value: -3.5 });
    expect(parseValue("1,250")).toEqual({ ok: true, value: 1250 });
  });

  it("rejects text that is not a number", () => {
    expect(parseValue("abc")).toEqual({ ok: false, reason: "invalid" });
    expect(parseValue("12x")).toEqual({ ok: false, reason: "invalid" });
    expect(parseValue("  ")).toEqual({ ok: false, reason: "empty" });
  });

  it("reports an error for a bad number but not for a blank row", () => {
    expect(rowIssues(row("Jan", "abc")).value).toBeDefined();
    expect(rowIssues(row("", "12")).label).toBeDefined();
    expect(rowIssues(row("", ""))).toEqual({});
  });
});

describe("chart data", () => {
  it("only charts rows with a label and a valid number", () => {
    const points = chartPoints([row("Jan", "10"), row("Feb", "oops"), row("", ""), row("Mar", "-4")]);
    expect(points.map((p) => [p.label, p.value])).toEqual([
      ["Jan", 10],
      ["Mar", -4],
    ]);
  });

  it("exports CSV with a header and quoted cells", () => {
    const csv = toCsv({ valueLabel: "Sales", rows: [row("Jan, week 1", "1,200"), row("Feb", "0")] });
    expect(csv).toBe('Category,Sales\r\n"Jan, week 1",1200\r\nFeb,0\r\n');
  });
});

describe("value formatting", () => {
  it("formats money in the chosen currency, not only dollars", () => {
    expect(formatValue(1200, { format: "currency", currency: "INR" }, { locale: "en-IN" })).toBe("₹1,200");
    expect(formatValue(1200, { format: "currency", currency: "EUR" }, { locale: "en-US" })).toBe("€1,200");
    expect(formatValue(45, { format: "percent", currency: "USD" }, { locale: "en-US" })).toBe("45%");
  });
});

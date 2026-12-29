import type { ValueFormat } from "./data";

export interface SampleSet {
  id: string;
  name: string;
  description: string;
  valueLabel: string;
  format: ValueFormat;
  rows: Array<[string, string]>;
}

export const SAMPLES: SampleSet[] = [
  {
    id: "sales",
    name: "Monthly sales",
    description: "Six months of shop revenue",
    valueLabel: "Sales",
    format: "currency",
    rows: [["Jan", "12400"], ["Feb", "15800"], ["Mar", "14200"], ["Apr", "19600"], ["May", "22300"], ["Jun", "20900"]],
  },
  {
    id: "attendance",
    name: "Attendance",
    description: "Students present each weekday",
    valueLabel: "Students present",
    format: "number",
    rows: [["Mon", "42"], ["Tue", "45"], ["Wed", "39"], ["Thu", "44"], ["Fri", "36"]],
  },
  {
    id: "energy",
    name: "Energy usage",
    description: "Household electricity in kWh",
    valueLabel: "Energy used (kWh)",
    format: "number",
    rows: [["Jan", "310"], ["Feb", "284"], ["Mar", "256"], ["Apr", "298"], ["May", "372"], ["Jun", "415"]],
  },
];

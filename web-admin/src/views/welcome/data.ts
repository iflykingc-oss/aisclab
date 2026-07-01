import { dayjs } from "./utils";

export interface ChartDataItem {
  bgColor: string;
  color: string;
  name: string;
  value: number;
  percent: string;
  data: number[];
}

export interface BarChartDataItem {
  name: string;
  data: number[];
}

export interface ProgressDataItem {
  label: string;
  percentage: number;
  color: string;
}

export interface TableRowData {
  id: number;
  date: string;
  [key: string]: any;
}

/** Get last N days labels */
export function getLastDaysLabels(n: number): string[] {
  const labels: string[] = [];
  const dayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  for (let i = n - 1; i >= 0; i--) {
    const d = dayjs().subtract(i, "day");
    labels.push(d.format("MM-DD") + " " + dayNames[d.day()]);
  }
  return labels;
}

/** Format timestamp */
export function formatTimestamp(ts: string | number): string {
  const d = dayjs(ts);
  return d.isValid() ? d.format("YYYY-MM-DD HH:mm") : "-";
}

/** Format number */
export function formatNumber(n: number): string {
  if (n >= 10000) return (n / 10000).toFixed(1) + "万";
  return n.toLocaleString();
}

/** Table data for the data table component */
export const tableData: Array<TableRowData> = [];

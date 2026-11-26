import { lazy } from "react";

/** Lazy entry points so recharts only loads on pages that draw charts. */
export const TrendChart = lazy(() => import("./charts").then((m) => ({ default: m.TrendChart })));
export const BarList = lazy(() => import("./charts").then((m) => ({ default: m.BarList })));
export const ColumnChart = lazy(() => import("./charts").then((m) => ({ default: m.ColumnChart })));
export const GroupedColumns = lazy(() => import("./charts").then((m) => ({ default: m.GroupedColumns })));
export type { Datum } from "./charts";

import { useMemo } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from "recharts";
import { useTheme } from "@/app/theme";

/**
 * Chart primitives. Loaded lazily (recharts is the heaviest dependency) and themed
 * from CSS tokens so light/dark palettes stay in one place.
 */

type Slot = 1 | 2 | 3 | 4 | 5;

function useTokens() {
  const { resolved } = useTheme();
  return useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => `hsl(${css.getPropertyValue(`--${name}`).trim()})`;
    return {
      series: (n: Slot) => v(`chart-${n}`),
      grid: v("border"),
      axis: v("subtle-foreground"),
      surface: v("surface"),
      text: v("foreground"),
      mode: resolved,
    };
  }, [resolved]);
}

export interface Datum {
  label: string;
  value: number;
}

function ChartTooltip({ active, payload, label, unit }: TooltipProps<number, string> & { unit?: string }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]!;
  return (
    <div className="rounded-lg border bg-surface-raised px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground">{label ?? item.payload?.label}</p>
      <p className="tabular mt-0.5 text-muted-foreground">
        <span className="font-semibold text-foreground">{item.value}</span> {unit}
      </p>
    </div>
  );
}

const axisProps = (color: string) => ({ tickLine: false, axisLine: false, tick: { fill: color, fontSize: 11 } }) as const;

/** Accessible data table mirror for screen readers. */
function SrTable({ data, caption, unit }: { data: Datum[]; caption: string; unit?: string }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <tbody>
        {data.map((d) => (
          <tr key={d.label}>
            <th scope="row">{d.label}</th>
            <td>
              {d.value} {unit}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TrendChart({
  data,
  label,
  unit = "patients",
  slot = 1,
  height = 240,
  curve = "monotone",
}: {
  data: Datum[];
  label: string;
  unit?: string;
  slot?: Slot;
  height?: number;
  /** Use "linear" for sparse daily counts so the line never overshoots between integers. */
  curve?: "monotone" | "linear";
}) {
  const t = useTokens();
  const color = t.series(slot);
  const id = `grad-${slot}`;
  return (
    <figure aria-label={label} className="m-0">
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={t.grid} strokeDasharray="3 3" />
            <XAxis dataKey="label" {...axisProps(t.axis)} dy={8} />
            <YAxis allowDecimals={false} {...axisProps(t.axis)} width={44} />
            <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ stroke: t.axis, strokeDasharray: "3 3" }} />
            <Area
              type={curve}
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#${id})`}
              dot={false}
              activeDot={{ r: 5, stroke: t.surface, strokeWidth: 2, fill: color }}
              isAnimationActive
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <SrTable data={data} caption={label} unit={unit} />
    </figure>
  );
}

/** Horizontal ranked bars with direct value labels — for magnitude by category. */
export function BarList({ data, label, unit, slot = 1 }: { data: Datum[]; label: string; unit?: string; slot?: Slot }) {
  const t = useTokens();
  const color = t.series(slot);
  const height = Math.max(72, data.length * 38 + 8);
  return (
    <figure aria-label={label} className="m-0">
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }} barCategoryGap={8}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="label" width={132} {...axisProps(t.axis)} tick={{ fill: t.text, fontSize: 12 }} />
            <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: t.grid, opacity: 0.4 }} />
            <Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} maxBarSize={20} label={{ position: "right", fill: t.axis, fontSize: 11 }} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <SrTable data={data} caption={label} unit={unit} />
    </figure>
  );
}

/** Vertical bars, optionally highlighting one bucket — used for distributions (histogram). */
export function ColumnChart({ data, label, unit, slot = 2, highlight, height = 220 }: { data: Datum[]; label: string; unit?: string; slot?: Slot; highlight?: string; height?: number }) {
  const t = useTokens();
  const color = t.series(slot);
  return (
    <figure aria-label={label} className="m-0">
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke={t.grid} strokeDasharray="3 3" />
            <XAxis dataKey="label" {...axisProps(t.axis)} dy={8} />
            <YAxis allowDecimals={false} {...axisProps(t.axis)} width={44} />
            <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: t.grid, opacity: 0.4 }} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={44}>
              {data.map((d) => (
                <Cell key={d.label} fill={color} fillOpacity={highlight && d.label !== highlight ? 0.45 : 1} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <SrTable data={data} caption={label} unit={unit} />
    </figure>
  );
}

/** Two-series grouped columns with an always-visible legend (identity never colour-alone). */
export function GroupedColumns({
  data,
  series,
  label,
  height = 240,
}: {
  data: Record<string, string | number>[];
  series: { key: string; name: string; slot: Slot }[];
  label: string;
  height?: number;
}) {
  const t = useTokens();
  return (
    <figure aria-label={label} className="m-0">
      <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="Legend">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: t.series(s.slot) }} aria-hidden />
            {s.name}
          </li>
        ))}
      </ul>
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }} barGap={2} barCategoryGap="24%">
            <CartesianGrid vertical={false} stroke={t.grid} strokeDasharray="3 3" />
            <XAxis dataKey="label" {...axisProps(t.axis)} dy={8} />
            <YAxis allowDecimals={false} {...axisProps(t.axis)} width={44} />
            <Tooltip
              cursor={{ fill: t.grid, opacity: 0.4 }}
              content={({ active, payload, label: l }) =>
                active && payload?.length ? (
                  <div className="rounded-lg border bg-surface-raised px-3 py-2 text-xs shadow-md">
                    <p className="mb-1 font-medium">{l}</p>
                    {payload.map((p) => (
                      <p key={String(p.dataKey)} className="tabular flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-sm" style={{ background: p.color }} aria-hidden />
                        {p.name}: <span className="font-semibold text-foreground">{p.value}</span>
                      </p>
                    ))}
                  </div>
                ) : null
              }
            />
            {series.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.name} fill={t.series(s.slot)} radius={[4, 4, 0, 0]} maxBarSize={24} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>Period</th>
            {series.map((s) => (
              <th key={s.key}>{s.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={String(d.label)}>
              <th scope="row">{d.label}</th>
              {series.map((s) => (
                <td key={s.key}>{d[s.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { PricePoint } from "./priceHistory.ts";

type PriceHistoryChartProps = {
  points: readonly PricePoint[];
  /** "foil" draws the line in the foil pill's gold. */
  finish: "nonFoil" | "foil";
  formatPrice: (cents: number) => string;
  formatDay: (day: number) => string;
  /** Accessible name of the chart (a one-line summary). */
  label: string;
};

const WIDTH = 320;
const HEIGHT = 150;
const PAD = { top: 10, right: 8, bottom: 22, left: 8 };

/**
 * D-078: a hand-drawn SVG line chart of daily prices. Days without data
 * break the line. Hovering, tapping or the arrow keys (when focused) show
 * one day's price in the readout above the chart.
 */
export default function PriceHistoryChart({
  points,
  finish,
  formatPrice,
  formatDay,
  label,
}: PriceHistoryChartProps) {
  const lastPriced = findLastPriced(points);
  const [active, setActive] = useState(lastPriced);
  const readoutId = useId();

  const priced = points.filter((point) => point.cents !== null) as {
    day: number;
    cents: number;
  }[];
  if (priced.length === 0) return null;

  const firstDay = points[0].day;
  const lastDay = points[points.length - 1].day;
  let min = Math.min(...priced.map((point) => point.cents));
  let max = Math.max(...priced.map((point) => point.cents));
  if (min === max) {
    // A flat line sits in the middle.
    min -= 1;
    max += 1;
  }
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = (day: number) =>
    PAD.left + (lastDay === firstDay ? plotWidth / 2 : ((day - firstDay) / (lastDay - firstDay)) * plotWidth);
  const y = (cents: number) => PAD.top + (1 - (cents - min) / (max - min)) * plotHeight;

  // One "M … L …" run per stretch of days with data.
  let line = "";
  let area = "";
  let run: string[] = [];
  const closeRun = () => {
    if (run.length === 0) return;
    line += `M${run.join("L")}`;
    const [firstX] = run[0].split(",");
    const [lastX] = run[run.length - 1].split(",");
    const base = (PAD.top + plotHeight).toFixed(1);
    area += `M${firstX},${base}L${run.join("L")}L${lastX},${base}Z`;
    run = [];
  };
  for (const point of points) {
    if (point.cents === null) closeRun();
    else run.push(`${x(point.day).toFixed(1)},${y(point.cents).toFixed(1)}`);
  }
  closeRun();
  const activePoint = points[active] ?? points[lastPriced];

  function indexAt(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const svgX = ((event.clientX - box.left) / box.width) * WIDTH;
    const ratio = (svgX - PAD.left) / plotWidth;
    const index = Math.round(ratio * (points.length - 1));
    return Math.min(points.length - 1, Math.max(0, index));
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      PageUp: -7,
      PageDown: 7,
    };
    let next: number;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = points.length - 1;
    else if (event.key in steps) next = active + steps[event.key];
    else return;
    event.preventDefault();
    setActive(Math.min(points.length - 1, Math.max(0, next)));
  }

  return (
    <div className={`price-chart price-chart--${finish}`}>
      <p id={readoutId} className="price-chart__readout" aria-live="polite">
        <span>{formatDay(activePoint.day)}</span>
        <strong className="price-chart__readout-price">{activePoint.cents === null ? "—" : formatPrice(activePoint.cents)}</strong>
      </p>
      <svg
        className="price-chart__svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={label}
        aria-describedby={readoutId}
        tabIndex={0}
        onPointerMove={(event) => setActive(indexAt(event))}
        onPointerDown={(event) => setActive(indexAt(event))}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setActive(lastPriced);
        }}
        onKeyDown={handleKeyDown}
      >
        <text className="price-chart__axis" x={PAD.left} y={PAD.top + 8}>
          {formatPrice(max)}
        </text>
        <text className="price-chart__axis" x={PAD.left} y={PAD.top + plotHeight - 4}>
          {formatPrice(min)}
        </text>
        <line
          className="price-chart__grid"
          x1={PAD.left}
          x2={WIDTH - PAD.right}
          y1={PAD.top + plotHeight}
          y2={PAD.top + plotHeight}
        />
        <path className="price-chart__area" d={area} />
        <path className="price-chart__line" d={line} />
        <line
          className="price-chart__cursor"
          x1={x(activePoint.day)}
          x2={x(activePoint.day)}
          y1={PAD.top}
          y2={PAD.top + plotHeight}
        />
        {activePoint.cents !== null && (
          <circle
            className="price-chart__dot"
            cx={x(activePoint.day)}
            cy={y(activePoint.cents)}
            r={3.5}
          />
        )}
        <text className="price-chart__axis" x={PAD.left} y={HEIGHT - 6}>
          {formatDay(firstDay)}
        </text>
        <text
          className="price-chart__axis price-chart__axis--end"
          x={WIDTH - PAD.right}
          y={HEIGHT - 6}
        >
          {formatDay(lastDay)}
        </text>
      </svg>
    </div>
  );
}

function findLastPriced(points: readonly PricePoint[]): number {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    if (points[index].cents !== null) return index;
  }
  return Math.max(0, points.length - 1);
}

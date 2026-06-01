import type { CoinDetail } from "@altintel/core";

export function MiniChart({ points }: { points: CoinDetail["chart"] }) {
  const width = 720;
  const height = 220;
  const closes = points.map((point) => point.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = Math.max(max - min, 0.0001);
  const path = points
    .map((point, index) => {
      const x = (index / Math.max(points.length - 1, 1)) * width;
      const y = height - ((point.close - min) / span) * (height - 24) - 12;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <div className="h-64 rounded-[8px] border border-border bg-surface p-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" role="img" aria-label="Mock price chart">
        <path d={path} className="chart-line" />
        {points.map((point, index) => {
          const barHeight = Math.max(4, Math.min(42, point.volume / 40000));
          return <rect key={point.time} x={(index / points.length) * width} y={height - barHeight} width="6" height={barHeight} fill="rgba(233,196,106,0.28)" />;
        })}
      </svg>
    </div>
  );
}

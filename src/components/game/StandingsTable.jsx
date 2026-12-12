import { cn } from "@/lib/utils";

export default function StandingsTable({ table, limit = 8 }) {
  const rows = table.slice(0, limit);
  return (
    <div className="overflow-x-auto rounded-2xl border border-border/70">
      <table className="w-full min-w-[320px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border/70 bg-secondary/40 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            <th className="w-10 px-3 py-2.5 text-left font-medium">#</th>
            <th className="px-3 py-2.5 text-left font-medium">Sürücü</th>
            <th className="hidden px-3 py-2.5 text-left font-medium sm:table-cell">Takım</th>
            <th className="w-12 px-2 py-2.5 text-right font-medium">G</th>
            <th className="w-14 px-3 py-2.5 text-right font-medium">P</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.id}
              className={cn(
                "border-b border-border/40 last:border-0",
                row.isPlayer ? "bg-primary/[0.09]" : "bg-card/40"
              )}
            >
              <td className="px-3 py-2.5">
                <span
                  className={cn(
                    "font-mono-num text-xs font-semibold",
                    index === 0 ? "text-[hsl(var(--gold))]" : "text-muted-foreground"
                  )}
                >
                  {index + 1}
                </span>
              </td>
              <td className="px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-1 rounded-full"
                    style={{ background: row.color || "#6b6f76" }}
                  />
                  <span
                    className={cn(
                      "truncate font-medium",
                      row.isPlayer ? "text-primary" : "text-foreground"
                    )}
                  >
                    {row.name}
                  </span>
                  {row.isPlayer && (
                    <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-primary">
                      Sen
                    </span>
                  )}
                </div>
              </td>
              <td className="hidden px-3 py-2.5 text-xs text-muted-foreground sm:table-cell">
                {row.team}
              </td>
              <td className="px-2 py-2.5 text-right font-mono-num text-xs text-muted-foreground">
                {row.wins}
              </td>
              <td className="px-3 py-2.5 text-right font-mono-num text-sm font-semibold text-foreground">
                {row.points}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
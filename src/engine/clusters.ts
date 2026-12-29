import type { Cell, Grid, Group, WinDetectionStrategy } from "./types.ts";
const key = (r: number, c: number) => r + "," + c;
export const clusterDetector: WinDetectionStrategy = {
  find(grid, config, profile) {
    const { minimum, diagonal } = profile.grid,
      rows = grid.length,
      cols = grid[0].length;
    const wilds = new Set(
      config.symbols.filter((s) => s.kind === "wild").map((s) => s.id),
    );
    const gems = config.symbols
      .filter((s) => s.kind === "gem")
      .map((s) => s.id)
      .sort();
    const dirs = diagonal
      ? [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ]
      : [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
    const used = new Set<string>(),
      result: Group[] = [];
    // Rebuild candidates after each assignment so a wildcard can belong to exactly one group.
    while (true) {
      let best: Group | undefined;
      for (const symbol of gems) {
        const seen = new Set<string>();
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            const eligible = (i: number, j: number) =>
              i >= 0 &&
              j >= 0 &&
              i < rows &&
              j < cols &&
              !used.has(key(i, j)) &&
              (grid[i][j] === symbol || wilds.has(grid[i][j]));
            if (seen.has(key(r, c)) || !eligible(r, c)) continue;
            const q: Cell[] = [{ row: r, col: c }];
            seen.add(key(r, c));
            let real = false;
            for (let i = 0; i < q.length; i++) {
              const { row, col } = q[i];
              if (grid[row][col] === symbol) real = true;
              for (const [dr, dc] of dirs) {
                const nr = row + dr,
                  nc = col + dc,
                  k = key(nr, nc);
                if (eligible(nr, nc) && !seen.has(k)) {
                  seen.add(k);
                  q.push({ row: nr, col: nc });
                }
              }
            }
            if (
              real &&
              q.length >= minimum &&
              (!best || q.length > best.cells.length)
            )
              best = { symbol, cells: q };
          }
      }
      if (!best) break;
      result.push(best);
      best.cells.forEach(({ row, col }) => used.add(key(row, col)));
    }
    return result;
  },
};

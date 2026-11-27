function ticks(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

function intervalTime(value) {
  const ms = Math.round(value / 10);
  const minutes = Math.floor(ms / 60000);
  const seconds = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  return `-${minutes}:${seconds}.${String(ms % 1000).padStart(3, '0')}`;
}

// The native race export stores timing in ten-thousandths of a second.
export function finishIntervals(rows) {
  const leaders = new Map(rows.filter(row => Number(row.position) === 1 && row.status === 'finished')
    .map(row => [row.result_group || 'Overall', row]));
  return rows.map(row => {
    if (row.gap || row.status !== 'finished' || Number(row.position) === 1) return row;
    const leader = leaders.get(row.result_group || 'Overall');
    if (!leader) return row;
    const laps = ticks(row.laps_completed);
    const leaderLaps = ticks(leader.laps_completed);
    if (laps !== null && leaderLaps !== null && leaderLaps > laps) return { ...row, gap: `-${leaderLaps - laps}L` };
    if (laps === null || laps !== leaderLaps) return row;
    const source = row.source_values;
    const elapsed = ticks(source?.cumulative_lap_time);
    const winningTime = ticks(leader.source_values?.cumulative_lap_time);
    const nativeInterval = ticks(row.result_group && row.result_group !== 'Overall' ? source?.class_interval : source?.interval);
    const interval = elapsed !== null && winningTime > 0 && elapsed >= winningTime ? elapsed - winningTime : nativeInterval;
    return interval !== null ? { ...row, gap: intervalTime(interval) } : row;
  });
}

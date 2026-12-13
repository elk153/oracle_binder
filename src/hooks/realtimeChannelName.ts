// D-093: every hook instance gets its own channel name. supabase-js returns the
// existing channel for a name that is already in use, and `removeChannel` is
// async, so a quick unmount and remount (React StrictMode) or two hooks at once
// would reuse a joined or closing channel and throw "cannot add
// postgres_changes callbacks after subscribe()".
export function realtimeChannelName(
  table: string,
  userId: string,
  instanceId: string = crypto.randomUUID(),
): string {
  return `invalidate-${table}-${userId}-${instanceId}`;
}

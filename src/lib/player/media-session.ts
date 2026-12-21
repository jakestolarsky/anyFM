export function bindMediaKeys(handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>>) {
  const session = navigator.mediaSession;
  if (!session) return;
  const actions: MediaSessionAction[] = [];
  for (const action of Object.keys(handlers) as MediaSessionAction[]) {
    try {
      session.setActionHandler(action, handlers[action]!);
      actions.push(action);
    } catch {
      // Browsers implement different subsets of Media Session actions.
    }
  }
  return () => {
    for (const action of actions) session.setActionHandler(action, null);
    session.metadata = null;
    session.playbackState = 'none';
    session.setPositionState?.();
  };
}

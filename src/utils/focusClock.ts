import type { FocusActivity } from '../services/api/learning.service';

export function readFocusPhase(session: FocusActivity, receivedAt: number, now: number) {
  const delta = session.status === 'IN_PROGRESS' ? Math.max(0, now - receivedAt) : 0;
  if (session.timerMode === 'stopwatch') {
    return { seconds: Math.floor((session.phaseElapsedMs + delta) / 1000), waitingForNextPhase: false };
  }
  const remaining = Math.max(0, session.phaseRemainingMs - delta);
  return { seconds: Math.ceil(remaining / 1000), waitingForNextPhase: session.status === 'IN_PROGRESS' && remaining === 0 };
}

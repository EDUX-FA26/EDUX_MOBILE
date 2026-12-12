export const COMPUTATIONAL_THINKING_KEYS = [
  'decomposition',
  'pattern_recognition',
  'abstraction',
  'algorithmic_thinking',
  'reflection',
] as const;

export type ComputationalThinkingKey = (typeof COMPUTATIONAL_THINKING_KEYS)[number];

export interface DimensionDeclaration {
  tool: string;
  aiTool: string;
  decision: string;
  prompt: string;
  response: string;
  responseSummary: string;
  reflection: string;
  studentReflection: string;
  isCompleted: boolean;
}

export type DeclarationMap = Record<ComputationalThinkingKey, DimensionDeclaration>;

export interface AuditScope {
  id: string;
  scope_title: string;
  scope_description: string;
  declarations: DeclarationMap;
}

export interface NormalizedAuditData {
  version?: string;
  scopes: AuditScope[];
  declarations: DeclarationMap;
  no_ai_used: boolean;
  noAiUsed: boolean;
  no_ai_note: string | null;
  noAiNote: string | null;
}

export const RUBRIC_LABELS: Record<
  ComputationalThinkingKey,
  { vi: string; en: string; maxScore: number }
> = {
  decomposition: {
    vi: 'Phân rã bài toán (Decomposition)',
    en: 'Decomposition',
    maxScore: 2,
  },
  pattern_recognition: {
    vi: 'Nhận diện mẫu (Pattern Recognition)',
    en: 'Pattern Recognition',
    maxScore: 2,
  },
  abstraction: {
    vi: 'Trừu tượng hóa (Abstraction)',
    en: 'Abstraction',
    maxScore: 2,
  },
  algorithmic_thinking: {
    vi: 'Tư duy thuật toán (Algorithmic Thinking)',
    en: 'Algorithmic Thinking',
    maxScore: 2,
  },
  reflection: {
    vi: 'Phản tư & Kiểm thử (Reflection)',
    en: 'Reflection',
    maxScore: 2,
  },
};

export function createEmptyDimension(): DimensionDeclaration {
  return {
    tool: '',
    aiTool: '',
    decision: 'Partially Modified',
    prompt: '',
    response: '',
    responseSummary: '',
    reflection: '',
    studentReflection: '',
    isCompleted: false,
  };
}

export function createDefaultDeclarations(): DeclarationMap {
  return {
    decomposition: createEmptyDimension(),
    pattern_recognition: createEmptyDimension(),
    abstraction: createEmptyDimension(),
    algorithmic_thinking: createEmptyDimension(),
    reflection: createEmptyDimension(),
  };
}

export function createEmptyScope(index = 0, title = 'Khai báo tổng quan', description = ''): AuditScope {
  return {
    id: `scope-${Date.now()}-${index + 1}`,
    scope_title: title,
    scope_description: description,
    declarations: createDefaultDeclarations(),
  };
}

function normalizeDimension(raw: Record<string, unknown> | undefined): DimensionDeclaration {
  const base = createEmptyDimension();
  if (!raw || typeof raw !== 'object') return base;
  const prompt = String(raw.prompt ?? raw.prompt_used ?? '');
  const reflection = String(raw.reflection ?? raw.studentReflection ?? '');
  const tool = String(raw.tool ?? raw.aiTool ?? '');
  const response = String(raw.response ?? raw.responseSummary ?? raw.aiResponseSummary ?? '');
  return {
    tool,
    aiTool: tool,
    decision: String(raw.decision ?? 'Partially Modified'),
    prompt,
    response,
    responseSummary: response,
    reflection,
    studentReflection: reflection,
    isCompleted: Boolean(prompt.trim() || reflection.trim() || tool.trim()),
  };
}

function normalizeDeclarationMap(raw: Record<string, unknown> | undefined): DeclarationMap {
  const result = createDefaultDeclarations();
  if (!raw || typeof raw !== 'object') return result;
  result.decomposition = normalizeDimension(raw.decomposition as Record<string, unknown>);
  result.pattern_recognition = normalizeDimension(
    (raw.pattern_recognition || raw.pattern) as Record<string, unknown>
  );
  result.abstraction = normalizeDimension(raw.abstraction as Record<string, unknown>);
  result.algorithmic_thinking = normalizeDimension(
    (raw.algorithmic_thinking || raw.algorithmic) as Record<string, unknown>
  );
  result.reflection = normalizeDimension(raw.reflection as Record<string, unknown>);
  return result;
}

export function normalizeAuditData(input: unknown): NormalizedAuditData {
  const defaultDeclarations = createDefaultDeclarations();
  const empty: NormalizedAuditData = {
    version: '2.0',
    scopes: [createEmptyScope(0)],
    declarations: defaultDeclarations,
    no_ai_used: false,
    noAiUsed: false,
    no_ai_note: null,
    noAiNote: null,
  };

  if (!input) return empty;
  let parsed: Record<string, unknown>;
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input) as Record<string, unknown>;
    } catch {
      return empty;
    }
  } else if (typeof input === 'object') {
    parsed = input as Record<string, unknown>;
  } else {
    return empty;
  }

  const noAi = Boolean(parsed.no_ai_used ?? parsed.noAiUsed);
  const noAiNote =
    typeof (parsed.no_ai_note ?? parsed.noAiNote) === 'string'
      ? String(parsed.no_ai_note ?? parsed.noAiNote)
      : null;

  let scopes: AuditScope[] = [];
  if (Array.isArray(parsed.scopes) && parsed.scopes.length > 0) {
    scopes = parsed.scopes.map((s, idx) => {
      const item = (s || {}) as Record<string, unknown>;
      return {
        id: String(item.id || `scope-${idx + 1}`),
        scope_title: String(item.scope_title || `Module ${idx + 1}`),
        scope_description: String(item.scope_description || ''),
        declarations: normalizeDeclarationMap(item.declarations as Record<string, unknown>),
      };
    });
  } else {
    const declarations = normalizeDeclarationMap(
      (parsed.declarations as Record<string, unknown>) || parsed
    );
    scopes = [
      {
        id: 'default',
        scope_title: 'Khai báo tổng quan',
        scope_description: '',
        declarations,
      },
    ];
  }

  return {
    version: String(parsed.version || '2.0'),
    scopes,
    declarations: scopes[0]?.declarations || defaultDeclarations,
    no_ai_used: noAi,
    noAiUsed: noAi,
    no_ai_note: noAiNote,
    noAiNote: noAiNote,
  };
}

export function serializeSubmissionNote(params: {
  scopes: AuditScope[];
  no_ai_used: boolean;
  no_ai_note?: string | null;
  isDraft: boolean;
  isEdit?: boolean;
}): string {
  const scopes = params.scopes.length > 0 ? params.scopes : [createEmptyScope(0)];
  return JSON.stringify({
    version: '2.0',
    scopes,
    declarations: scopes[0].declarations,
    isEdit: Boolean(params.isEdit),
    isDraft: Boolean(params.isDraft),
    savedAt: new Date().toISOString(),
    no_ai_used: Boolean(params.no_ai_used),
    no_ai_note: params.no_ai_note || null,
  });
}

export interface StudentQuotaErrorDetails {
  code: 'STUDENT_LIMIT_EXCEEDED';
  message: string;
  studentLimit: number;
  activeStudents: number;
  requested: number;
  remainingSlots: number;
}

export function parseQuotaExceededError(err: unknown): StudentQuotaErrorDetails | null {
  const data = (
    err as {
      response?: {
        data?: {
          code?: string;
          message?: string;
          details?: Record<string, unknown>;
          data?: Record<string, unknown>;
        };
      };
    }
  )?.response?.data;
  if (!data) return null;
  const code = data.code || (data.details?.code as string | undefined);
  if (code !== 'STUDENT_LIMIT_EXCEEDED') return null;
  const payload = (data.details || data.data || data) as Record<string, unknown>;
  const studentLimit = Number(payload.student_limit ?? payload.studentLimit ?? 0);
  const activeStudents = Number(payload.active_students ?? payload.activeStudents ?? 0);
  const requested = Number(payload.requested ?? payload.new_students_count ?? 0);
  const remainingSlots = Math.max(
    0,
    Number(payload.remaining_student_slots ?? payload.remaining ?? studentLimit - activeStudents)
  );
  return {
    code: 'STUDENT_LIMIT_EXCEEDED',
    message: data.message || 'Vượt quá giới hạn số sinh viên của gói dịch vụ.',
    studentLimit,
    activeStudents,
    requested,
    remainingSlots,
  };
}

export interface FocusSessionLike {
  status?: 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED' | 'CANCELLED' | string;
  timerMode?: 'pomodoro' | 'stopwatch' | string;
  plannedSeconds?: number;
  focusMinutes?: number;
  elapsedSeconds?: number;
  startedAt?: string | null;
  lastResumedAt?: string | null;
  accumulatedSeconds?: number;
}

/**
 * Compute live elapsed and remaining seconds from real timestamps so timer stays accurate across app backgrounding.
 */
export function computeFocusTimerState(session: FocusSessionLike | null, nowMs = Date.now()): {
  elapsedSeconds: number;
  remainingSeconds: number;
  totalTargetSeconds: number;
  isRunning: boolean;
} {
  if (!session) {
    return { elapsedSeconds: 0, remainingSeconds: 25 * 60, totalTargetSeconds: 25 * 60, isRunning: false };
  }
  const totalTargetSeconds = Number(session.plannedSeconds ?? (session.focusMinutes ?? 25) * 60);
  const baseElapsed = Number(session.elapsedSeconds ?? session.accumulatedSeconds ?? 0);
  const isRunning = session.status === 'IN_PROGRESS';

  let runningDelta = 0;
  if (isRunning) {
    const anchorStr = session.lastResumedAt || session.startedAt;
    if (anchorStr) {
      const anchorMs = Date.parse(anchorStr);
      if (Number.isFinite(anchorMs)) {
        runningDelta = Math.max(0, Math.floor((nowMs - anchorMs) / 1000));
      }
    }
  }

  const elapsedSeconds = baseElapsed + runningDelta;
  const remainingSeconds =
    session.timerMode === 'stopwatch' ? 0 : Math.max(0, totalTargetSeconds - elapsedSeconds);

  return { elapsedSeconds, remainingSeconds, totalTargetSeconds, isRunning };
}

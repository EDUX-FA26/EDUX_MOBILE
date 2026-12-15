import { describe, expect, test } from '@jest/globals';
import {
  COMPUTATIONAL_THINKING_KEYS,
  computeFocusTimerState,
  normalizeAuditData,
  parseQuotaExceededError,
  serializeSubmissionNote,
} from '../src/utils/aiAuditHelper';
import {
  isRoleAllowed,
  resolveHomeRouteByRole,
  resolveLandingRoute,
} from '../src/utils/navigationGuard';
import { vi } from '../src/locales/vi';
import { en } from '../src/locales/en';

describe('EDUX-MOBILE Core Contracts & Logic', () => {
  test('TC-01/04: Role Guard & Landing Route Resolution', () => {
    expect(
      resolveLandingRoute({
        bootstrapped: false,
        user: null,
        accessToken: null,
        schoolStatus: 'idle',
        effectiveRole: null,
      })
    ).toBeNull();

    expect(
      resolveLandingRoute({
        bootstrapped: true,
        user: null,
        accessToken: null,
        schoolStatus: 'idle',
        effectiveRole: null,
      })
    ).toBe('/(auth)/login');

    expect(
      resolveLandingRoute({
        bootstrapped: true,
        user: { id: 'u1', is_first_login: true },
        accessToken: 'tok',
        schoolStatus: 'ready',
        effectiveRole: 'student',
      })
    ).toBe('/(auth)/first-login-change-password');

    expect(resolveHomeRouteByRole('student')).toBe('/(student)/(tabs)');
    expect(resolveHomeRouteByRole('lecturer')).toBe('/(lecturer)/(tabs)');
    expect(resolveHomeRouteByRole('school_admin')).toBe('/(school-admin)/(tabs)');
    expect(resolveHomeRouteByRole('manager')).toBe('/(manager)/(tabs)');
    expect(resolveHomeRouteByRole('superadmin')).toBe('/(superadmin)/(tabs)');

    expect(isRoleAllowed('student', ['student'])).toBe(true);
    expect(isRoleAllowed('student', ['lecturer', 'school_admin'])).toBe(false);
  });

  test('TC-05: 5-Stage Computational Thinking AI Audit Serialization & Normalization', () => {
    const base = normalizeAuditData(null);
    expect(Object.keys(base.declarations)).toEqual(expect.arrayContaining([...COMPUTATIONAL_THINKING_KEYS]));
    base.scopes[0].declarations.decomposition.tool = 'ChatGPT';
    base.scopes[0].declarations.decomposition.prompt = 'Break down microservice';
    base.scopes[0].declarations.decomposition.reflection = 'Verified boundaries';

    const serialized = serializeSubmissionNote({
      scopes: base.scopes,
      no_ai_used: false,
      isDraft: false,
    });
    const parsed = normalizeAuditData(serialized);
    expect(parsed.declarations.decomposition.tool).toBe('ChatGPT');
    expect(parsed.declarations.decomposition.prompt).toBe('Break down microservice');
    expect(parsed.declarations.decomposition.reflection).toBe('Verified boundaries');
    expect(parsed.declarations.decomposition.isCompleted).toBe(true);
  });

  test('TC-06: Student Quota Exceeded Error Parser', () => {
    const err = {
      response: {
        data: {
          code: 'STUDENT_LIMIT_EXCEEDED',
          message: 'Exceeds student limit',
          student_limit: 100,
          active_students: 95,
          requested: 20,
          remaining_student_slots: 5,
        },
      },
    };
    const parsed = parseQuotaExceededError(err);
    expect(parsed).not.toBeNull();
    expect(parsed?.studentLimit).toBe(100);
    expect(parsed?.activeStudents).toBe(95);
    expect(parsed?.requested).toBe(20);
    expect(parsed?.remainingSlots).toBe(5);
  });

  test('TC-07: Timestamp-based Focus Timer Calculation', () => {
    const startMs = Date.UTC(2026, 11, 15, 10, 0, 0);
    const nowMs = Date.UTC(2026, 11, 15, 10, 10, 30); // +630s
    const state = computeFocusTimerState(
      {
        status: 'IN_PROGRESS',
        timerMode: 'pomodoro',
        focusMinutes: 25,
        elapsedSeconds: 0,
        startedAt: new Date(startMs).toISOString(),
      },
      nowMs
    );
    expect(state.isRunning).toBe(true);
    expect(state.elapsedSeconds).toBe(630);
    expect(state.remainingSeconds).toBe(25 * 60 - 630);
  });

  test('TC-08: VI and EN Locale Dictionaries Have Matching Top-Level & Nested Keys', () => {
    const viSections = Object.keys(vi).sort();
    const enSections = Object.keys(en).sort();
    expect(viSections).toEqual(enSections);

    for (const section of viSections) {
      const kVi = Object.keys((vi as Record<string, Record<string, string>>)[section]).sort();
      const kEn = Object.keys((en as Record<string, Record<string, string>>)[section]).sort();
      expect(kVi).toEqual(kEn);
    }
  });
});

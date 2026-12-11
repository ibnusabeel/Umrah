import { create } from "zustand";

/**
 * Quiz session state (T-032; SPEC US-6 "completion is session-level only"; DESIGN S-10/S-11).
 *
 * Deliberately NOT persisted: there is no `persist` middleware, no storage key and no write to
 * `ub.*`. A reload therefore starts with no session, which is the documented safe state
 * ("reload mid-quiz → S-8 list"). Answers are per lesson and reset on retake.
 */
export type QuizSession = {
  started: boolean;
  answers: (number | null)[];
};

export type QuizStore = {
  sessions: Record<string, QuizSession>;
  start: (lessonId: string, questionCount: number) => void;
  answer: (lessonId: string, questionIndex: number, optionIndex: number) => void;
  reset: (lessonId: string, questionCount: number) => void;
};

const freshSession = (questionCount: number): QuizSession => ({
  started: true,
  answers: Array.from({ length: questionCount }, () => null),
});

export const useQuizStore = create<QuizStore>((set) => ({
  sessions: {},
  start: (lessonId, questionCount) =>
    set((state) => ({ sessions: { ...state.sessions, [lessonId]: freshSession(questionCount) } })),
  answer: (lessonId, questionIndex, optionIndex) =>
    set((state) => {
      const session = state.sessions[lessonId];
      if (!session || session.answers[questionIndex] !== null) return state;
      const answers = [...session.answers];
      answers[questionIndex] = optionIndex;
      return { sessions: { ...state.sessions, [lessonId]: { ...session, answers } } };
    }),
  reset: (lessonId, questionCount) =>
    set((state) => ({ sessions: { ...state.sessions, [lessonId]: freshSession(questionCount) } })),
}));

/** Answers a learner has actually submitted (0..3). */
export const answeredCount = (session: QuizSession | undefined): number =>
  session ? session.answers.filter((answer) => answer !== null).length : 0;

/** Correct count for a lesson's question list. */
export const correctCount = (session: QuizSession | undefined, correctIndexes: readonly number[]): number =>
  session
    ? session.answers.reduce<number>(
        (total, answer, index) => total + (answer !== null && answer === correctIndexes[index] ? 1 : 0),
        0,
      )
    : 0;

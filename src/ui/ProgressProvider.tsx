"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_LEARNER_STATE,
  createLocalProgressStore,
  type LastVisitedModule,
  type LearnerProfileState,
} from "../progress";
import type { CurriculumCourseSummary } from "../types";

export interface CourseProgressSummary {
  completed: number;
  total: number;
  percent: number;
}

export interface ProgressContextValue {
  state: LearnerProfileState;
  hydrated: boolean;
  toggleModuleComplete: (moduleId: string) => void;
  isModuleComplete: (moduleId: string) => boolean;
  markVisited: (info: Omit<LastVisitedModule, "updatedAt">) => void;
  setDisplayName: (name: string) => void;
  resetProgress: () => void;
  getCourseProgress: (courseSlug: string) => CourseProgressSummary;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);
const emptySubscribe = () => () => {};

export function ProgressProvider({
  storageKey,
  courses,
  children,
}: {
  storageKey: string;
  courses: readonly CurriculumCourseSummary[];
  children: ReactNode;
}) {
  const store = useMemo(
    () => createLocalProgressStore(storageKey),
    [storageKey]
  );

  const state = useSyncExternalStore(
    store.subscribe,
    store.load,
    () => DEFAULT_LEARNER_STATE
  );
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const toggleModuleComplete = useCallback(
    (moduleId: string) => {
      const prev = store.load();
      const exists = prev.completedModuleIds.includes(moduleId);
      const completedModuleIds = exists
        ? prev.completedModuleIds.filter((id) => id !== moduleId)
        : [...prev.completedModuleIds, moduleId];
      store.save({ ...prev, completedModuleIds });
    },
    [store]
  );

  const isModuleComplete = useCallback(
    (moduleId: string) => state.completedModuleIds.includes(moduleId),
    [state.completedModuleIds]
  );

  const markVisited = useCallback(
    (info: Omit<LastVisitedModule, "updatedAt">) => {
      const prev = store.load();
      if (
        prev.lastVisited &&
        prev.lastVisited.courseSlug === info.courseSlug &&
        prev.lastVisited.moduleSlug === info.moduleSlug &&
        prev.lastVisited.title === info.title
      ) {
        return;
      }
      store.save({
        ...prev,
        lastVisited: {
          ...info,
          updatedAt: new Date().toISOString(),
        },
      });
    },
    [store]
  );

  const setDisplayName = useCallback(
    (name: string) => {
      const prev = store.load();
      store.save({ ...prev, displayName: name });
    },
    [store]
  );

  const resetProgress = useCallback(() => {
    store.reset();
  }, [store]);

  const getCourseProgress = useCallback(
    (courseSlug: string): CourseProgressSummary => {
      const course = courses.find((c) => c.slug === courseSlug);
      if (!course || course.modules.length === 0) {
        return { completed: 0, total: 0, percent: 0 };
      }
      const completedSet = new Set(state.completedModuleIds);
      const completed = course.modules.filter((m) =>
        completedSet.has(m.id)
      ).length;
      const total = course.modules.length;
      return {
        completed,
        total,
        percent: Math.round((completed / total) * 100),
      };
    },
    [courses, state.completedModuleIds]
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      hydrated,
      toggleModuleComplete,
      isModuleComplete,
      markVisited,
      setDisplayName,
      resetProgress,
      getCourseProgress,
    }),
    [
      state,
      hydrated,
      toggleModuleComplete,
      isModuleComplete,
      markVisited,
      setDisplayName,
      resetProgress,
      getCourseProgress,
    ]
  );

  return (
    <ProgressContext.Provider value={value}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error("useProgress must be used inside a ProgressProvider");
  }
  return ctx;
}

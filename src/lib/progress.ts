export interface LastVisitedModule {
  courseSlug: string;
  moduleSlug: string;
  title: string;
  updatedAt: string;
}

export interface LearnerProfileState {
  displayName: string;
  completedModuleIds: string[];
  lastVisited: LastVisitedModule | null;
}

export const DEFAULT_LEARNER_STATE: LearnerProfileState = {
  displayName: "",
  completedModuleIds: [],
  lastVisited: null,
};

export interface ProgressStore {
  load(): LearnerProfileState;
  save(state: LearnerProfileState): void;
  reset(): void;
  subscribe(listener: () => void): () => void;
}

const STORAGE_KEY = "robotics-concepts-progress-v1";
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedParsed: LearnerProfileState = DEFAULT_LEARNER_STATE;

function sanitizeState(raw: unknown): LearnerProfileState {
  if (!raw || typeof raw !== "object") return DEFAULT_LEARNER_STATE;
  const record = raw as Record<string, unknown>;
  const displayName =
    typeof record.displayName === "string" ? record.displayName : "";
  const completedModuleIds = Array.isArray(record.completedModuleIds)
    ? Array.from(
        new Set(
          record.completedModuleIds.filter(
            (item): item is string => typeof item === "string"
          )
        )
      )
    : [];

  let lastVisited: LastVisitedModule | null = null;
  if (record.lastVisited && typeof record.lastVisited === "object") {
    const lv = record.lastVisited as Record<string, unknown>;
    if (
      typeof lv.courseSlug === "string" &&
      typeof lv.moduleSlug === "string" &&
      typeof lv.title === "string" &&
      typeof lv.updatedAt === "string"
    ) {
      lastVisited = {
        courseSlug: lv.courseSlug,
        moduleSlug: lv.moduleSlug,
        title: lv.title,
        updatedAt: lv.updatedAt,
      };
    }
  }

  return {
    displayName,
    completedModuleIds,
    lastVisited,
  };
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export const localProgressStore: ProgressStore = {
  load() {
    if (typeof window === "undefined") return DEFAULT_LEARNER_STATE;
    try {
      const serialized = window.localStorage.getItem(STORAGE_KEY);
      if (!serialized) {
        cachedRaw = null;
        cachedParsed = DEFAULT_LEARNER_STATE;
        return DEFAULT_LEARNER_STATE;
      }
      if (serialized === cachedRaw) {
        return cachedParsed;
      }
      cachedRaw = serialized;
      cachedParsed = sanitizeState(JSON.parse(serialized));
      return cachedParsed;
    } catch {
      return DEFAULT_LEARNER_STATE;
    }
  },
  save(state) {
    if (typeof window === "undefined") return;
    try {
      const serialized = JSON.stringify(state);
      cachedRaw = serialized;
      cachedParsed = state;
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Storage may be unavailable in private browsing or restricted contexts
    }
    emitChange();
  },
  reset() {
    if (typeof window === "undefined") return;
    try {
      cachedRaw = null;
      cachedParsed = DEFAULT_LEARNER_STATE;
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    emitChange();
  },
  subscribe(listener) {
    listeners.add(listener);
    if (typeof window === "undefined") {
      return () => {
        listeners.delete(listener);
      };
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        cachedRaw = null;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
};

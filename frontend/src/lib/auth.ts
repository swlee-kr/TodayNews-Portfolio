import { useSyncExternalStore } from "react";
import { http, setUnauthorizedHandler } from "./http";
import type { User } from "./types";

/**
 * 로그인 상태. 토큰은 HttpOnly 쿠키에 있어 여기에 두지 않고, 화면 표시용 사용자 정보만 메모리에 둔다.
 * 새로고침하면 /auth/me로 쿠키가 아직 유효한지 서버에 물어 되살린다.
 * React 밖(라우터 loader, axios 인터셉터)에서도 써야 해서 작은 외부 저장소로 둔다.
 */
interface AuthState {
  user: User | null;
  /** 서버에 로그인 여부를 한 번 확인했는지 */
  checked: boolean;
}

let state: AuthState = { user: null, checked: false };
let restoring: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<AuthState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export const auth = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  setUser(user: User) {
    set({ user, checked: true });
  },
  clear() {
    set({ user: null });
  },
  /** 앱을 처음 열 때 한 번만 서버에 묻는다 */
  restore(): Promise<void> {
    if (state.checked) return Promise.resolve();
    restoring ??= http
      .get<User>("/auth/me")
      .then((res) => set({ user: res.data }))
      .catch(() => set({ user: null }))
      .finally(() => {
        set({ checked: true });
        restoring = null;
      });
    return restoring;
  },
  async logout() {
    try {
      await http.post("/auth/logout");
    } finally {
      set({ user: null });
    }
  },
};

setUnauthorizedHandler(() => auth.clear());

export function useAuth() {
  const { user } = useSyncExternalStore(auth.subscribe, auth.get);
  return { user, isLoggedIn: !!user, isAdmin: user?.role === "ADMIN" };
}

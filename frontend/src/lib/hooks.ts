import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

/** 타이핑이 멈춘 뒤에만 바뀌는 값(검색 요청을 모아서 보낸다) */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/** 잠깐 보였다 사라지는 알림 한 줄 */
export function useToast(duration = 2800) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback(
    (msg: string) => {
      setMessage(msg);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(""), duration);
    },
    [duration],
  );
  useEffect(() => () => clearTimeout(timer.current), []);
  return { message, show };
}

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

interface FetchState<T> {
  key: string;
  data?: T;
  error?: unknown;
}

/**
 * key가 바뀔 때마다 다시 불러온다. 이전 요청은 취소해 늦게 온 응답이 화면을 덮지 않게 한다.
 * 불러오는 중 여부는 "지금 key의 결과가 왔는지"로 계산해 effect 안에서 상태를 미리 바꾸지 않는다.
 */
export function useFetch<T>(key: string, fetcher: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<FetchState<T> | null>(null);
  const run = useEffectEvent((signal: AbortSignal) => fetcher(signal));

  useEffect(() => {
    const ctrl = new AbortController();
    run(ctrl.signal).then(
      (data) => setState({ key, data }),
      (error: unknown) => {
        if (!ctrl.signal.aborted) setState({ key, error });
      },
    );
    return () => ctrl.abort();
  }, [key]);

  const settled = state?.key === key;
  return {
    data: settled ? state.data : undefined,
    error: settled ? state.error : undefined,
    loading: !settled,
  };
}

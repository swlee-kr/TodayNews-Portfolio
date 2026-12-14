import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useMatches } from "react-router";
import { StockPredictionContext } from "@/lib/stockPrediction";
import { AppHeader } from "./AppHeader";
import { StockPrediction } from "./StockPrediction";

/** 라우트의 handle에 화면 제목과 머리글·바닥글 표시 여부를 적는다 */
export interface RouteHandle {
  title?: string;
  /** 로그인·회원가입처럼 머리글 없이 보여줄 화면은 false */
  chrome?: boolean;
}

const SITE = "TodayNews";

export function RootLayout() {
  const [predictionOpen, setPredictionOpen] = useState(false);
  const matches = useMatches();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  const handle = (matches.findLast((m) => m.handle)?.handle ?? {}) as RouteHandle;
  const showChrome = handle.chrome !== false;

  // 화면이 바뀌면 탭 제목을 바꾸고, 키보드·스크린리더 사용자를 새 본문으로 옮긴다
  useEffect(() => {
    document.title = handle.title ? `${handle.title} · ${SITE}` : `${SITE} · AI 경제 뉴스 요약`;
  }, [handle.title]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <StockPredictionContext.Provider value={() => setPredictionOpen(true)}>
      <a href="#main" className="skip-link">
        본문으로 건너뛰기
      </a>
      {showChrome && <AppHeader />}
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      {showChrome && (
        <footer className="app-footer">
          <div className="container footer-inner">
            <span className="footer-brand">TodayNews</span>
            <span>뉴스 출처: 연합뉴스 RSS · 요약은 AI가 생성하며 오류가 있을 수 있습니다.</span>
          </div>
        </footer>
      )}
      {predictionOpen && <StockPrediction onClose={() => setPredictionOpen(false)} />}
    </StockPredictionContext.Provider>
  );
}

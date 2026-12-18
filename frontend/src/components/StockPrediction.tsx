import { useId, useRef, useState, type FormEvent } from "react";
import axios, { isAxiosError } from "axios";
import { cx } from "@/lib/hooks";
import { serverMessage, statusOf } from "@/lib/http";
import { Icon } from "./Icon";
import { Modal } from "./Modal";
import s from "./StockPrediction.module.css";

const PREDICT_URL = "https://openai.highbuff.com/?method=portfolioAI&name=";
const POPULAR = ["삼성전자", "SK하이닉스", "현대차", "NAVER", "카카오", "LG에너지솔루션"];
// 외부 예측 서버가 응답하지 않으면 로딩이 끝나지 않으므로 이 시간이 지나면 끊는다
const PREDICT_TIMEOUT_MS = 15_000;
const isImageUrl = (v: string) => /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(v);

function predictError(err: unknown): string {
  if (isAxiosError(err) && (err.code === "ECONNABORTED" || err.code === "ETIMEDOUT")) {
    return "예측 서버의 응답이 너무 늦어요. 잠시 후 다시 시도해주세요.";
  }
  const status = statusOf(err);
  if (status === 429) return "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.";
  if (status && status >= 500) return `예측 서버가 응답하지 않아요 (${status}).`;
  if (status) return serverMessage(err) ?? `요청을 처리하지 못했어요 (${status}).`;
  return "네트워크 연결을 확인해주세요.";
}

/** AI 주가 예측: 외부 예측 API가 돌려준 그래프 이미지(또는 설명 글)를 보여준다 */
export function StockPrediction({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ stock: string; prediction: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);

  async function predict(name: string) {
    const stock = name.trim();
    if (!stock) {
      setError("종목명을 입력해주세요.");
      inputRef.current?.focus();
      return;
    }
    setLoading(true);
    setError("");
    setFailed(false);
    setResult(null);
    try {
      // 로그인 쿠키가 실리지 않도록 공용 http 클라이언트가 아닌 axios를 그대로 쓴다
      const { data } = await axios.get<unknown>(PREDICT_URL + encodeURIComponent(stock), {
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        timeout: PREDICT_TIMEOUT_MS,
      });
      if (data) {
        setResult({ stock, prediction: typeof data === "string" ? data : JSON.stringify(data, null, 2) });
      } else {
        setFailed(true);
        setError("예측 데이터를 불러올 수 없습니다.");
      }
    } catch (err) {
      setFailed(true);
      setError(predictError(err));
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void predict(query);
  }

  function pick(name: string) {
    setQuery(name);
    void predict(name);
  }

  return (
    <Modal onClose={onClose} labelledBy={titleId} className={s.stock} initialFocus={inputRef}>
      <header className={s.head}>
        <div className={s.headIcon}>
          <Icon name="trending-up" size={22} />
        </div>
        <div>
          <h2 id={titleId} className={s.title}>
            AI 주가 예측
          </h2>
          <p className={s.sub}>종목명을 입력하면 AI가 예상 흐름을 그래프로 보여줘요.</p>
        </div>
        <button type="button" className={cx("icon-btn", s.close)} aria-label="닫기" onClick={onClose}>
          <Icon name="x" />
        </button>
      </header>

      <div className={s.body}>
        <form className={s.searchRow} onSubmit={onSubmit}>
          <label className={s.search}>
            <span className="sr-only">종목명</span>
            <Icon name="search" size={18} className={s.searchIcon} />
            <input
              ref={inputRef}
              name="stock"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={cx("input", s.searchInput)}
              placeholder="예: 삼성전자…"
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "예측 중…" : "예측하기"}
          </button>
        </form>

        <div className={s.quick} role="group" aria-label="자주 찾는 종목">
          <span className={s.quickLabel} aria-hidden="true">
            자주 찾는 종목
          </span>
          {POPULAR.map((name) => (
            <button key={name} type="button" className={s.quickChip} disabled={loading} onClick={() => pick(name)}>
              {name}
            </button>
          ))}
        </div>

        {error && (
          <p id={errorId} className={s.error} role="alert">
            <Icon name="alert-triangle" size={16} />
            {error}
          </p>
        )}

        <div className={s.result} aria-live="polite">
          {loading ? (
            <div className="state">
              <div className="spinner" />
              <p>{query} 데이터를 분석하고 있어요…</p>
            </div>
          ) : result ? (
            <div className={s.prediction}>
              <div className={s.predictionHead}>
                <h3 className={s.predictionTitle}>{result.stock}</h3>
                <span className={s.badge}>AI 예측</span>
              </div>
              <div className={s.predictionBody}>
                {isImageUrl(result.prediction) ? (
                  <img src={result.prediction} width={800} height={450} alt={`${result.stock} 주가 예측 그래프`} />
                ) : (
                  <p className={s.predictionText}>{result.prediction}</p>
                )}
              </div>
            </div>
          ) : failed ? (
            <div className="state">
              <Icon name="alert-triangle" />
              <p className="state-title">예측 결과를 가져오지 못했어요</p>
              <p>종목명을 확인하거나 잠시 후 다시 시도해주세요.</p>
              <button type="button" className="btn btn-ghost" onClick={() => void predict(query)}>
                <Icon name="refresh" />
                다시 시도
              </button>
            </div>
          ) : (
            <div className="state">
              <Icon name="trending-up" />
              <p>예측할 종목을 검색하거나 위에서 골라보세요.</p>
            </div>
          )}
        </div>
      </div>

      <footer className={s.disclaimer}>
        <Icon name="info" size={16} />
        예측 결과는 참고용이며 투자 결과를 보장하지 않습니다. 투자의 책임은 본인에게 있습니다.
      </footer>
    </Modal>
  );
}

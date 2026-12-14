import { cx } from "@/lib/hooks";
import { useOpenStockPrediction } from "@/lib/stockPrediction";
import { Icon } from "./Icon";
import s from "./AppIntro.module.css";

const todayLabel = () =>
  new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(new Date());

/** 홈 첫 화면: 오늘 날짜와 서비스 한 줄 소개, 주가 예측 바로가기 */
export function AppIntro() {
  const openPrediction = useOpenStockPrediction();
  return (
    <section className={s.masthead}>
      <div className={cx("container", s.mastheadInner)} data-enter>
        <div>
          <p className={cx(s.dateline, "num")}>{todayLabel()}</p>
          <h1 className={s.title}>
            오늘의 경제 뉴스,
            <br />
            AI가 핵심만 정리했습니다
          </h1>
          <p className={s.lede}>연합뉴스 기사를 카테고리별로 모으고 요약과 관련 종목까지 한 번에 보여드려요.</p>
        </div>
        <div className={cx("card", s.cta)}>
          <div className={s.ctaIcon}>
            <Icon name="trending-up" size={22} />
          </div>
          <div>
            <p className={s.ctaTitle}>관심 종목의 흐름이 궁금하다면</p>
            <p className={s.ctaSub}>종목명만 입력하면 AI 예측 그래프를 보여드려요.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openPrediction}>
            주가 예측하기
            <Icon name="arrow-right" />
          </button>
        </div>
      </div>
    </section>
  );
}

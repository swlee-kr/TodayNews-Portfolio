import { useId, useMemo } from "react";
import { formatDate, parseSummary } from "@/lib/format";
import { cx } from "@/lib/hooks";
import type { NewsItem } from "@/lib/types";
import { Icon } from "./Icon";
import { Modal } from "./Modal";
import s from "./NewsDetailModal.module.css";

/** 뉴스 카드를 누르면 열리는 AI 요약 전문 */
export function NewsDetailModal({ post, onClose }: { post: NewsItem; onClose: () => void }) {
  const titleId = useId();
  const sections = useMemo(() => parseSummary(post), [post]);
  return (
    <Modal onClose={onClose} labelledBy={titleId} className={s.detail}>
      <header className={s.detailHead}>
        <div className={s.meta}>
          <span className="chip" data-cat={post.category}>
            {post.category}
          </span>
          <span className="num">{formatDate(post.pubDate)}</span>
          <span aria-hidden="true">·</span>
          <span>{post.source || "연합뉴스"}</span>
        </div>
        <button type="button" className={cx("icon-btn", s.close)} aria-label="닫기" onClick={onClose}>
          <Icon name="x" />
        </button>
        <h2 id={titleId} className={s.title}>
          {post.title}
        </h2>
      </header>

      <div className={s.aiBanner}>
        <Icon name="sparkles" size={16} />
        AI가 원문을 요약한 내용입니다. 투자 판단 전 원문을 꼭 확인하세요.
      </div>

      <div className={s.body}>
        {sections.length ? (
          sections.map((sec, i) => (
            <section key={i} className={s.block}>
              {sec.heading && <h3 className={s.blockTitle}>{sec.heading}</h3>}
              {sec.lines.map((line, j) => (
                <p key={j} className={s.blockText}>
                  {line}
                </p>
              ))}
            </section>
          ))
        ) : (
          <p className={s.empty}>요약된 내용이 없습니다.</p>
        )}
      </div>

      <footer className={s.detailFoot}>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          닫기
        </button>
        {post.link && (
          <a href={post.link} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            원문 기사 보기
            <Icon name="external-link" />
            <span className="sr-only">(새 창)</span>
          </a>
        )}
      </footer>
    </Modal>
  );
}

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useBlocker, useNavigate } from "react-router";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Icon } from "@/components/Icon";
import { formatCount } from "@/lib/format";
import { cx } from "@/lib/hooks";
import { errorMessage, http } from "@/lib/http";
import s from "./PostWritePage.module.css";

const TITLE_MAX = 100;
const CONTENT_MAX = 10000;

export default function PostWritePage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [titleError, setTitleError] = useState("");
  const [contentError, setContentError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const savedRef = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const dirty = !!(title.trim() || content.trim());

  // 작성 중에 다른 화면으로 가면 확인한다(등록을 마친 뒤에는 묻지 않는다)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !savedRef.current && currentLocation.pathname !== nextLocation.pathname,
  );

  // 탭을 닫거나 새로고침할 때는 브라우저 기본 확인창
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (savedRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  async function submitPost(e: FormEvent) {
    e.preventDefault();
    setError("");
    const tErr = title.trim() ? "" : "제목을 입력해주세요.";
    const cErr = !content.trim()
      ? "내용을 입력해주세요."
      : content.length > CONTENT_MAX
        ? `내용은 ${formatCount(CONTENT_MAX)}자 이하로 입력해주세요.`
        : "";
    setTitleError(tErr);
    setContentError(cErr);
    if (tErr || cErr) {
      (tErr ? titleRef : contentRef).current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await http.post("/posts", { title, content });
      savedRef.current = true;
      navigate("/board");
    } catch (err) {
      setError(errorMessage(err, "글 등록에 실패했어요. 잠시 후 다시 시도해주세요."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={cx("container", s.page)}>
      <Link to="/board" className="back-link">
        <Icon name="arrow-left" size={18} />
        목록으로
      </Link>

      <form className={cx("card", s.write)} onSubmit={submitPost} noValidate>
        <h1 className={s.writeTitle}>새 글 작성</h1>

        <div className="field">
          <div className={s.labelRow}>
            <label className="field-label" htmlFor="post-title">
              제목
            </label>
            <span className={cx(s.counter, "num")}>
              {title.length}/{TITLE_MAX}
            </span>
          </div>
          <input
            ref={titleRef}
            id="post-title"
            name="title"
            autoComplete="off"
            type="text"
            className="input"
            maxLength={TITLE_MAX}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={!!titleError}
            aria-describedby={titleError ? "title-error" : undefined}
            placeholder="예: 금리 동결 이후 은행주 전망…"
          />
          {titleError && (
            <p id="title-error" className="field-error">
              {titleError}
            </p>
          )}
        </div>

        <div className="field">
          <div className={s.labelRow}>
            <label className="field-label" htmlFor="post-content">
              내용
            </label>
            <span className={cx(s.counter, "num")}>{formatCount(content.length)}자</span>
          </div>
          <textarea
            ref={contentRef}
            id="post-content"
            name="content"
            autoComplete="off"
            className="input"
            rows={12}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            aria-invalid={!!contentError}
            aria-describedby={contentError ? "content-error" : undefined}
            placeholder="투자 아이디어나 뉴스에 대한 생각을 자유롭게 적어주세요…"
          />
          {contentError && (
            <p id="content-error" className="field-error">
              {contentError}
            </p>
          )}
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className={s.actions}>
          <button type="button" className="btn btn-ghost" onClick={() => navigate("/board")}>
            취소
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "등록 중…" : "등록하기"}
          </button>
        </div>
      </form>

      {blocker.state === "blocked" && (
        <ConfirmDialog
          title="작성 중인 글이 있어요"
          message="지금 나가면 쓰던 내용이 사라져요."
          confirmLabel="나가기"
          cancelLabel="계속 쓰기"
          danger
          onConfirm={() => blocker.proceed()}
          onCancel={() => blocker.reset()}
        />
      )}
    </div>
  );
}

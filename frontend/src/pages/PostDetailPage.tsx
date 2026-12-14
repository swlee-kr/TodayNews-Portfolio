import { useCallback, useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ConfirmDialog, type ConfirmOptions } from "@/components/ConfirmDialog";
import { Icon } from "@/components/Icon";
import { Toast } from "@/components/Toast";
import { useAuth } from "@/lib/auth";
import { formatDateTime, initial, loginPath } from "@/lib/format";
import { cx, useToast } from "@/lib/hooks";
import { errorMessage, http } from "@/lib/http";
import type { Comment, PostDetail } from "@/lib/types";
import s from "./PostDetailPage.module.css";

type PendingConfirm = ConfirmOptions & { run: () => Promise<void> };

export default function PostDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { message: toastMessage, show: showToast } = useToast();

  const [post, setPost] = useState<PostDetail | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [sending, setSending] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);

  const isMine = (name: string | null | undefined) => !!name && name === user?.name;

  const loadComments = useCallback(async () => {
    const { data } = await http.get<Comment[]>(`/posts/${id}/comments`);
    setComments([...data].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
  }, [id]);

  useEffect(() => {
    let alive = true;
    http
      .get<PostDetail>(`/posts/${id}`)
      .then(({ data }) => {
        if (!alive) return;
        setPost(data);
        return loadComments().catch(() => showToast("댓글을 불러오지 못했어요."));
      })
      .catch(() => alive && setPost(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id, loadComments, showToast]);

  async function submitComment(e?: FormEvent) {
    e?.preventDefault();
    const content = newComment.trim();
    if (!content || sending) return;
    setSending(true);
    setCommentError("");
    try {
      await http.post(`/posts/${id}/comments`, { content });
      setNewComment("");
      await loadComments();
    } catch (err) {
      setCommentError(errorMessage(err, "댓글 작성에 실패했어요."));
    } finally {
      setSending(false);
    }
  }

  // Enter 등록 · Shift+Enter 줄바꿈 (한글 조합 중인 Enter는 무시)
  function onCommentKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submitComment();
    }
  }

  function askDeletePost(p: PostDetail) {
    setConfirm({
      title: "이 글을 삭제할까요?",
      message: `'${p.title}' 글과 댓글이 함께 삭제되고, 되돌릴 수 없어요.`,
      confirmLabel: "삭제",
      danger: true,
      run: async () => {
        await http.delete(`/posts/${p.id}`);
        navigate("/board");
      },
    });
  }

  function askDeleteComment(c: Comment) {
    setConfirm({
      title: "댓글을 삭제할까요?",
      message: "삭제한 댓글은 되돌릴 수 없어요.",
      confirmLabel: "삭제",
      danger: true,
      run: async () => {
        await http.delete(`/posts/${id}/comments/${c.id}`);
        await loadComments();
        showToast("댓글을 삭제했어요.");
      },
    });
  }

  async function runConfirm() {
    const c = confirm;
    setConfirm(null);
    if (!c) return;
    try {
      await c.run();
    } catch (err) {
      showToast(errorMessage(err, "삭제에 실패했어요."));
    }
  }

  return (
    <div className={cx("container", s.page)}>
      <Link to="/board" className="back-link">
        <Icon name="arrow-left" size={18} />
        목록으로
      </Link>

      {loading ? (
        <div className="card state" aria-busy="true" aria-label="글 불러오는 중">
          <div className="spinner" />
        </div>
      ) : post ? (
        <>
          <article className={cx("card", s.post)}>
            <header className={s.postHead}>
              <h1 className={s.postTitle}>{post.title}</h1>
              <div className={s.postMeta}>
                <span className={cx("avatar", s.avatar)} aria-hidden="true">
                  {initial(post.author?.name)}
                </span>
                <span className={s.author}>{post.author?.name || "알 수 없음"}</span>
                <time className={cx("num", s.date)} dateTime={post.createdAt}>
                  {formatDateTime(post.createdAt)}
                </time>
                {isMine(post.author?.name) && (
                  <button type="button" className={cx("btn btn-ghost", s.dangerBtn)} onClick={() => askDeletePost(post)}>
                    <Icon name="trash" />
                    삭제
                  </button>
                )}
              </div>
            </header>
            <div className={s.postContent}>{post.content}</div>
          </article>

          <section className={cx("card", s.comments)} aria-labelledby="comments-title">
            <h2 id="comments-title" className={s.commentsTitle}>
              <Icon name="message-circle" size={18} />
              댓글 <span className="num">{comments.length}</span>
            </h2>

            {comments.length === 0 ? (
              <p className={s.noComments}>첫 댓글을 남겨보세요.</p>
            ) : (
              <ul className={s.commentList}>
                {comments.map((c) => (
                  <li key={c.id} className={s.comment}>
                    <span className={cx("avatar", s.avatarSm)} aria-hidden="true">
                      {initial(c.authorName)}
                    </span>
                    <div className={s.commentBody}>
                      <div className={s.commentHead}>
                        <span className={s.author}>{c.authorName}</span>
                        <time className={cx("num", s.date)} dateTime={c.createdAt}>
                          {formatDateTime(c.createdAt)}
                        </time>
                        {isMine(c.authorName) && (
                          <button
                            type="button"
                            className={cx("icon-btn danger", s.smBtn)}
                            aria-label="댓글 삭제"
                            onClick={() => askDeleteComment(c)}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </div>
                      <p className={s.commentContent}>{c.content}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {user ? (
              <form className={s.commentForm} onSubmit={submitComment}>
                <label htmlFor="comment-input" className="sr-only">
                  댓글 입력
                </label>
                <textarea
                  id="comment-input"
                  name="comment"
                  autoComplete="off"
                  className="input"
                  rows={2}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={onCommentKey}
                  aria-invalid={!!commentError}
                  aria-describedby={commentError ? "comment-error" : undefined}
                  placeholder="댓글 쓰기… (Enter 등록 · Shift+Enter 줄바꿈)"
                />
                <button type="submit" className="btn btn-primary" disabled={sending || !newComment.trim()}>
                  {sending ? <span className="spinner sm" aria-hidden="true" /> : <Icon name="send" />}
                  등록
                </button>
              </form>
            ) : (
              <p className={s.loginPrompt}>
                댓글은 로그인한 회원만 남길 수 있어요.
                <Link to={loginPath(pathname)} className="btn btn-ghost btn-sm">
                  로그인하고 댓글 쓰기
                </Link>
              </p>
            )}
            {commentError && (
              <p id="comment-error" className={s.commentError} role="alert">
                {commentError}
              </p>
            )}
          </section>
        </>
      ) : (
        <div className="card state">
          <Icon name="inbox" />
          <p className="state-title">해당 글을 찾을 수 없어요</p>
          <Link to="/board" className="btn btn-ghost">
            목록으로
          </Link>
        </div>
      )}

      {confirm && <ConfirmDialog {...confirm} onConfirm={runConfirm} onCancel={() => setConfirm(null)} />}
      <Toast message={toastMessage} />
    </div>
  );
}

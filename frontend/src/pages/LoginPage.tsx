import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { AuthLayout } from "@/components/AuthLayout";
import { auth } from "@/lib/auth";
import { safeNext } from "@/lib/format";
import { cx } from "@/lib/hooks";
import { errorMessage, http, serverMessage } from "@/lib/http";
import type { User } from "@/lib/types";
import s from "./AuthForm.module.css";

export default function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const registered = params.get("registered") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError("이메일과 비밀번호를 모두 입력해주세요.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const { data } = await http.post<{ user: User }>("/auth/login", { email, password });
      auth.setUser(data.user);
      navigate(safeNext(params.get("next")), { replace: true });
    } catch (err) {
      // 401은 "다시 로그인" 안내가 아니라 서버가 준 문구(이메일·비밀번호 오류, 시도 제한)를 보여준다
      setError(serverMessage(err) ?? errorMessage(err, "로그인에 실패했어요. 이메일과 비밀번호를 확인해주세요."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="다시 오신 걸 환영해요" subtitle="이메일로 로그인하고 오늘의 뉴스를 확인하세요.">
      {registered && (
        <p className={cx("notice", s.notice)} role="status">
          회원가입이 완료됐어요. 가입한 이메일로 로그인해주세요.
        </p>
      )}
      <form className={s.form} onSubmit={handleLogin} noValidate>
        <div className="field">
          <label className="field-label" htmlFor="login-email">
            이메일
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            className="input"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="email"
            required
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="login-password">
            비밀번호
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            className="input"
            autoComplete="current-password"
            required
            placeholder="비밀번호 입력…"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className={cx("btn btn-primary btn-block", s.submit)} disabled={submitting}>
          {submitting ? "로그인 중…" : "로그인"}
        </button>
      </form>
      <p className={s.alt}>
        아직 계정이 없나요? <Link to="/register">회원가입</Link>
      </p>
    </AuthLayout>
  );
}

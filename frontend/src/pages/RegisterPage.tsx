import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { AuthLayout } from "@/components/AuthLayout";
import { cx } from "@/lib/hooks";
import { http, serverMessage } from "@/lib/http";
import s from "./AuthForm.module.css";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const field = (key: keyof typeof form) => ({
    name: key,
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError("이름, 이메일, 비밀번호를 모두 입력해주세요.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await http.post("/auth/register", form);
      navigate("/login?registered=1");
    } catch (err) {
      setError(serverMessage(err) ?? "회원가입에 실패했어요. 다시 시도해주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="계정 만들기" subtitle="30초면 가입하고 AI 뉴스 요약을 바로 볼 수 있어요.">
      <form className={s.form} onSubmit={handleRegister} noValidate>
        <div className="field">
          <label className="field-label" htmlFor="reg-name">
            이름
          </label>
          <input id="reg-name" type="text" className="input" autoComplete="name" required placeholder="예: 홍길동" {...field("name")} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="reg-email">
            이메일
          </label>
          <input
            id="reg-email"
            type="email"
            className="input"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="email"
            required
            placeholder="name@example.com"
            {...field("email")}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="reg-password">
            비밀번호
          </label>
          <input
            id="reg-password"
            type="password"
            className="input"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            placeholder="8자 이상…"
            {...field("password")}
          />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className={cx("btn btn-primary btn-block", s.submit)} disabled={submitting}>
          {submitting ? "가입 중…" : "회원가입"}
        </button>
      </form>
      <p className={s.alt}>
        이미 계정이 있나요? <Link to="/login">로그인</Link>
      </p>
    </AuthLayout>
  );
}

import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { cx } from "@/lib/hooks";
import { Icon } from "./Icon";
import s from "./AuthLayout.module.css";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** 로그인·회원가입 공통 화면: 왼쪽 서비스 소개, 오른쪽 입력 폼 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const switchClass = ({ isActive }: { isActive: boolean }) => cx(s.switchLink, isActive && s.active);
  return (
    <div className={s.auth}>
      <aside className={s.brandPanel}>
        <Link to="/" className={s.brand} aria-label="TodayNews 홈">
          <span className={s.brandMark} aria-hidden="true">
            T
          </span>
          <span translate="no">TodayNews</span>
        </Link>
        <div>
          <h1 className={s.pitchTitle}>
            바쁜 아침,
            <br />
            경제 뉴스는 3분이면 충분해요
          </h1>
          <ul className={s.features}>
            <li>
              <Icon name="sparkles" size={18} />
              연합뉴스 기사를 AI가 핵심만 요약
            </li>
            <li>
              <Icon name="trending-up" size={18} />
              관심 종목의 AI 주가 예측 그래프
            </li>
            <li>
              <Icon name="messages" size={18} />
              투자자끼리 의견을 나누는 자유게시판
            </li>
          </ul>
        </div>
        <p className={s.fine}>요약과 예측은 참고용이며 투자 판단의 책임은 본인에게 있습니다.</p>
      </aside>

      <section className={s.formPanel}>
        <div className={s.formWrap} data-enter>
          <nav className={s.switch} aria-label="로그인 또는 회원가입">
            <NavLink to="/login" className={switchClass}>
              로그인
            </NavLink>
            <NavLink to="/register" className={switchClass}>
              회원가입
            </NavLink>
          </nav>
          <h2 className={s.formTitle}>{title}</h2>
          {subtitle && <p className={s.formSub}>{subtitle}</p>}
          {children}
        </div>
      </section>
    </div>
  );
}

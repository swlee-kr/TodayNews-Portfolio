import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { auth, useAuth } from "@/lib/auth";
import { initial, loginPath } from "@/lib/format";
import { cx } from "@/lib/hooks";
import { useOpenStockPrediction } from "@/lib/stockPrediction";
import { Icon, type IconName } from "./Icon";
import s from "./AppHeader.module.css";

function NavItem({ to, icon, label, end }: { to: string; icon: IconName; label: string; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => cx(s.navLink, isActive && s.active)}>
      <Icon name={icon} size={18} />
      <span className={s.navLabel}>{label}</span>
    </NavLink>
  );
}

export function AppHeader() {
  const { user, isLoggedIn, isAdmin } = useAuth();
  const openPrediction = useOpenStockPrediction();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);

  // 메뉴 바깥을 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!userRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    await auth.logout();
    // 뉴스는 로그인 없이도 볼 수 있으니 뉴스 홈으로
    navigate("/");
  }

  return (
    <header className={s.header}>
      <div className={cx("container", s.headerInner)}>
        <Link to="/" className={s.brand} aria-label="TodayNews 홈">
          <span className={s.brandMark} aria-hidden="true">
            T
          </span>
          <span className={s.brandName} translate="no">
            TodayNews
          </span>
        </Link>

        <nav className={s.nav} aria-label="주요 메뉴">
          <NavItem to="/" end icon="newspaper" label="뉴스" />
          <NavItem to="/board" icon="messages" label="투자 게시판" />
          {isAdmin && <NavItem to="/admin" icon="shield" label="관리자" />}
        </nav>

        <div className={s.actions}>
          <button type="button" className={cx("btn btn-accent", s.predictBtn)} aria-label="AI 주가 예측" onClick={openPrediction}>
            <Icon name="trending-up" />
            <span className={s.predictLabel}>AI 주가 예측</span>
          </button>

          {isLoggedIn ? (
            <div className={s.user} ref={userRef}>
              <button
                type="button"
                className={s.avatar}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="내 계정 메뉴"
                onClick={() => setMenuOpen((v) => !v)}
              >
                {initial(user?.name)}
              </button>
              {menuOpen && (
                <div className={cx(s.menu, "pop-in")} role="menu">
                  <div className={s.menuHead}>
                    <span className={s.menuName}>{user?.name}님</span>
                    <span className={s.menuEmail}>{user?.email}</span>
                  </div>
                  <button type="button" className={s.menuItem} role="menuitem" onClick={handleLogout}>
                    <Icon name="log-out" size={18} />
                    로그아웃
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to={loginPath(pathname + search)} className="btn btn-ghost">
              로그인
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

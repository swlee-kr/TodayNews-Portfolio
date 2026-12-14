import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cx } from "@/lib/hooks";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  /** 확인 대화상자는 alertdialog */
  role?: "dialog" | "alertdialog";
  className?: string;
  /** 열릴 때 처음 포커스를 줄 요소. 없으면 대화상자 자체 */
  initialFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

/**
 * 모든 모달의 공통 동작: 바깥을 누르거나 Esc로 닫기, Tab이 안에서만 돌기,
 * 뒤 화면 스크롤 막기, 닫히면 열기 전 포커스로 돌려주기.
 * 부모가 열려 있을 때만 렌더링한다.
 */
export function Modal({ onClose, labelledBy, describedBy, role = "dialog", className, initialFocus, children }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const lastFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (initialFocus?.current ?? dialogRef.current)?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      const root = dialogRef.current;
      if (e.key !== "Tab" || !root) return;
      const els = root.querySelectorAll<HTMLElement>(FOCUSABLE);
      const first = els[0];
      const last = els[els.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      lastFocus?.focus?.();
    };
    // 열릴 때 한 번만 설정한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={cx("dialog", className)}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

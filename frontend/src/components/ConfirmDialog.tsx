import { useId, useRef } from "react";
import { cx } from "@/lib/hooks";
import { Icon } from "./Icon";
import { Modal } from "./Modal";
import s from "./ConfirmDialog.module.css";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface ConfirmDialogProps extends ConfirmOptions {
  onConfirm: () => void;
  onCancel: () => void;
}

/** 되돌리기 어려운 작업 전에 묻는 대화상자. 실수로 Enter를 눌러도 지워지지 않게 취소에 먼저 포커스를 둔다. */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = "확인",
  cancelLabel = "취소",
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const id = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Modal
      role="alertdialog"
      onClose={onCancel}
      labelledBy={`${id}-title`}
      describedBy={`${id}-desc`}
      className={s.confirm}
      initialFocus={cancelRef}
    >
      <div className={cx(s.icon, danger && s.danger)} aria-hidden="true">
        <Icon name={danger ? "alert-triangle" : "info"} size={22} />
      </div>
      <h2 id={`${id}-title`} className={s.title}>
        {title}
      </h2>
      <p id={`${id}-desc`} className={s.desc}>
        {message}
      </p>
      <div className={s.actions}>
        <button ref={cancelRef} type="button" className="btn btn-ghost" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className={cx("btn", danger ? "btn-danger" : "btn-primary")} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

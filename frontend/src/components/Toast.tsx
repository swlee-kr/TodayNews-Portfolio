/** 화면 아래에 잠깐 뜨는 알림. 스크린리더에도 읽힌다. */
export function Toast({ message }: { message: string }) {
  return (
    <p className="toast" role="status" aria-live="polite">
      {message && (
        <span key={message} className="toast-inner">
          {message}
        </span>
      )}
    </p>
  );
}

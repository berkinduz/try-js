import { signal } from "@preact/signals";
import "./Toast.css";

interface ToastData {
  message: string;
  type: "success" | "warning" | "error";
  id: number;
  action?: { label: string; onClick: () => void };
}

let toastId = 0;
const toasts = signal<ToastData[]>([]);
const statusIcon: Record<ToastData["type"], string> = {
  success: "m5 8 2 2 4-4M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z",
  warning: "M8 5.75V8.5m0 2.25h.01M7.1 2.9a1 1 0 0 1 1.8 0l5.1 9a1 1 0 0 1-.9 1.6H2.9a1 1 0 0 1-.9-1.6l5.1-9Z",
  error: "m6 6 4 4m0-4-4 4m8-2A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z",
};

export function showToast(
  message: string,
  type: ToastData["type"] = "success",
  duration = 2500,
  action?: ToastData["action"],
) {
  const id = ++toastId;
  toasts.value = [...toasts.value, { message, type, id, action }];
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }, duration);
}

export function ToastContainer() {
  if (toasts.value.length === 0) return null;

  return (
    <div class="toast-container" role="status" aria-live="polite">
      {toasts.value.map((t) => (
        <div key={t.id} class={`toast toast--${t.type}`}>
          <svg class="toast__icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d={statusIcon[t.type]} />
          </svg>
          <span>{t.message}</span>
          {t.action && <button type="button" onClick={() => {
            toasts.value = toasts.value.filter(item => item.id !== t.id);
            t.action?.onClick();
          }}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  );
}

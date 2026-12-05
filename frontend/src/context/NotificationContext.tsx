import { createContext, useCallback, useContext, useMemo, useState } from "react";

type NotificationTone = "success" | "error" | "info";

type AppNotification = {
  id: number;
  message: string;
  tone: NotificationTone;
};

type NotificationContextValue = {
  notify: (message: string, tone?: NotificationTone) => void;
  browserPermission: NotificationPermission | "unsupported";
  requestBrowserPermission: () => Promise<NotificationPermission | "unsupported">;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

function currentBrowserPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

/** In-product feedback with an optional, user-approved browser notification. */
export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | "unsupported">(currentBrowserPermission);

  const dismiss = useCallback((id: number) => {
    setNotifications((current) => current.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((message: string, tone: NotificationTone = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1_000);
    setNotifications((current) => [...current, { id, message, tone }].slice(-3));
    window.setTimeout(() => dismiss(id), 4_800);

    if (browserPermission === "granted" && "Notification" in window) {
      try {
        new Notification("Pawnhop", {
          body: message,
          tag: `pawnhop-${tone}`,
        });
      } catch {
        // The in-product notice remains available if the browser rejects a
        // native notification (for example due to OS-level settings).
      }
    }
  }, [browserPermission, dismiss]);

  const requestBrowserPermission = useCallback(async () => {
    if (!("Notification" in window)) {
      setBrowserPermission("unsupported");
      return "unsupported" as const;
    }

    const permission = await Notification.requestPermission();
    setBrowserPermission(permission);
    return permission;
  }, []);

  const value = useMemo(() => ({ notify, browserPermission, requestBrowserPermission }), [notify, browserPermission, requestBrowserPermission]);

  return <NotificationContext.Provider value={value}>
    {children}
    <div className="notifications" aria-live="polite" aria-relevant="additions">
      {notifications.map((notification) => <div className={`notification notification--${notification.tone}`} key={notification.id} role={notification.tone === "error" ? "alert" : "status"}>
        <span>{notification.message}</span>
        <button type="button" aria-label="Закрыть уведомление" onClick={() => dismiss(notification.id)}>×</button>
      </div>)}
    </div>
  </NotificationContext.Provider>;
}

export function useNotifications() {
  const value = useContext(NotificationContext);
  if (!value) throw new Error("useNotifications must be used inside NotificationProvider");
  return value;
}

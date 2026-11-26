import { Bell } from "lucide-react";
import { Link } from "react-router-dom";
import { useNotifications } from "../hooks/useNotifications";

export function NotificationBell() {
  const { data } = useNotifications(0, 1);
  const unread = data?.unread_count || 0;
  return (
    <Link
      className="icon-button notification-bell"
      to="/notifications"
      aria-label="Notificações"
      title={unread ? `${unread} notificações não lidas` : "Notificações"}
    >
      <Bell size={20} />
      {unread > 0 && (
        <span className="notification-count" aria-hidden="true">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}

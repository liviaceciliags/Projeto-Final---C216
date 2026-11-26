import { useEffect } from "react";
import { useResource } from "./useResource";

export function useNotifications(offset = 0, limit = 20) {
  const resource = useResource(
    `/notifications?offset=${offset}&limit=${limit}`,
  );
  const { reload } = resource;
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "hidden") reload();
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    window.addEventListener("notifications-changed", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("notifications-changed", refresh);
    };
  }, [reload]);
  return resource;
}

export function refreshNotifications() {
  window.dispatchEvent(new Event("notifications-changed"));
}

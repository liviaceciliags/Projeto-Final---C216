import { useEffect, useState } from "react";
import { marketToday } from "../lib/dates";

export function useMarketDay() {
  const [today, setToday] = useState(marketToday);
  useEffect(() => {
    const update = () => setToday(marketToday());
    const timer = setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  return today;
}

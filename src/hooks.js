import { useEffect, useRef, useState } from "react";
import { dayKey } from "./lib/date.js";

/* 今日の日付（"2026-11-19" の形）を返します。
   開いたまま日をまたいでも、画面に戻ってきたときと1分ごとに確かめ直します。 */
export function useToday() {
  const [today, setToday] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const check = () => setToday(dayKey(new Date()));
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);
    const timer = setInterval(check, 60 * 1000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", check);
      clearInterval(timer);
    };
  }, []);
  return today;
}

/* 画面の上に少しの間だけ出るお知らせ（トースト）です */
export function useToast(duration = 2600) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const notify = (message) => {
    clearTimeout(timer.current);
    setToast({ message });
    timer.current = setTimeout(() => setToast(null), duration);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return [toast, notify];
}

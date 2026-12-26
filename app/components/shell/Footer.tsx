import { useEffect, useState } from "react";
import { ThemeToggle } from "../theme-toggle";

export function Footer() {
  const year = new Date().getFullYear();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formattedDateTime = now
    ? now.toLocaleString("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : "";

  return (
    <footer className="fiori-footer">
      <div className="fiori-footer-inner">
        <span>© {year} Nama Perusahaan Anda</span>
        <div className="fiori-footer-links">
          {formattedDateTime && (
            <span className="fiori-footer-clock">{formattedDateTime}</span>
          )}
          <span>v1.0.0</span>
          <ThemeToggle/>
        </div>
      </div>
    </footer>
  );
}
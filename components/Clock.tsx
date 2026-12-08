"use client";
import { useState, useEffect } from "react";
import { dayCount } from "@/lib/model";
export function Clock({
  start,
  end,
  label,
}: {
  start: string;
  end?: string;
  label: string;
}) {
  const [today, setDay] = useState<Date | null>(null);
  useEffect(() => {
    setDay(new Date());
    if (end) return;
    const id = setInterval(() => setDay(new Date()), 60000);
    return () => clearInterval(id);
  }, [end]);
  return (
    <div>
      <span className="clock">
        {today ? dayCount(start, today, end).toLocaleString("en-ZA") : "—"}{" "}
        <small>days</small>
      </span>
      <p>{label}</p>
      <small className="entry-meta">
        {end ? "Closed interval" : "Calendar days · Africa/Johannesburg"} ·{" "}
        {start}
        {end && " — " + end}
      </small>
    </div>
  );
}

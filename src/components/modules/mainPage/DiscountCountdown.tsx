"use client";

import { useEffect, useState } from "react";
import { Clock3, Timer } from "lucide-react";
import { e2p } from "@/utils/replaceNumbers";

interface DiscountCountdownProps {
  endsAt: string | Date;
  className?: string;
}

function formatRemaining(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${e2p(pad(hours))}:${e2p(pad(minutes))}:${e2p(pad(seconds))}`;
}

export default function DiscountCountdown({
  endsAt,
  className = "",
}: DiscountCountdownProps) {
  const [remaining, setRemaining] = useState<number | null>(null);
  const endTimestamp = new Date(endsAt).getTime();

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, endTimestamp - Date.now()));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [endTimestamp]);

  if (remaining === null || remaining <= 0 || !Number.isFinite(endTimestamp)) {
    return null;
  }

  return (
    <div
      className={`box-border inline-flex items-center justify-between gap-4 bg-sky-600 dark:bg-sky-700 px-3 py-1.5 text-sm font-bold text-white rounded-2xl tabular-nums shadow-lg transition-transform duration-500 ${className}`}
      dir="rtl"
      aria-label={`زمان باقی‌مانده تخفیف: ${formatRemaining(remaining)}`}
    >
      <div>
        <div className="flex items-center gap-1.5">
          <Timer
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
          strokeWidth={3}
        />
        <span>پایان تخفیف</span>
        </div>
      </div>
      <span className="inline-block min-w-20 max-w-fit text-center">{formatRemaining(remaining)}</span>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatElapsedTime } from "@/lib/utils";

interface TimerProps {
  startedAt: number;
}

export function Timer({ startedAt }: TimerProps) {
  const [seconds, setSeconds] = useState(() => Math.floor((Date.now() - startedAt) / 1000));

  useEffect(() => {
    const interval = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [startedAt]);

  const label = useMemo(() => formatElapsedTime(seconds), [seconds]);

  return (
    <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs">
      <Clock3 className="h-3.5 w-3.5" />
      {label}
    </Badge>
  );
}
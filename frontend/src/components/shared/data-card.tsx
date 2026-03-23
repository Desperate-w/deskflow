"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export interface DataCardProps {
  title: string;
  value: string | number;
  trend?: { value: number; isUp: boolean };
  subtitle?: string;
  className?: string;
}

export function DataCard({
  title,
  value,
  trend,
  subtitle,
  className,
}: DataCardProps) {
  return (
    <Card className={cn(className)}>
      <CardHeader className="pb-2">
        <p className="text-sm text-muted-foreground">{title}</p>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold">{value}</span>
          {trend && (
            <span
              className={cn(
                "flex items-center text-sm font-medium",
                trend.isUp ? "text-green-600" : "text-red-600"
              )}
            >
              {trend.isUp ? (
                <ArrowUp className="mr-0.5 h-4 w-4" />
              ) : (
                <ArrowDown className="mr-0.5 h-4 w-4" />
              )}
              {Math.abs(trend.value)}%
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

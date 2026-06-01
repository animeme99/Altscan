import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

export function TabBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex gap-1 overflow-x-auto rounded-[8px] border border-border bg-surface p-1", className)}>{children}</div>;
}

export function TabButton({
  active,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      className={cn(
        "min-h-8 whitespace-nowrap rounded-[6px] px-3 text-sm text-muted transition hover:text-foreground",
        active && "bg-panel-strong text-foreground",
        className
      )}
      {...props}
    />
  );
}

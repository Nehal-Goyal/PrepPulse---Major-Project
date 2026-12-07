import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: {
    box: "h-7 w-7 rounded-lg",
    svg: "h-4 w-4",
    text: "text-base",
    gap: "gap-2",
  },
  md: {
    box: "h-9 w-9 rounded-xl",
    svg: "h-5 w-5",
    text: "text-xl",
    gap: "gap-2.5",
  },
  lg: {
    box: "h-11 w-11 rounded-xl",
    svg: "h-6 w-6",
    text: "text-2xl",
    gap: "gap-3",
  },
} as const;

export function Logo({ size = "md", className }: LogoProps) {
  const styles = sizeMap[size];

  return (
    <span className={cn("inline-flex items-center select-none", styles.gap, className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-violet to-accent text-primary-foreground shadow-sm",
          styles.box
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={styles.svg}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Pulse line */}
          <path
            d="M2.5 14H6.5L8.5 9.5L11 17.5L13.5 12H15.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Small paper-plane motif */}
          <path
            d="M15.5 12L21.5 6.5L18.5 14.5L16.8 12.6L15.5 12Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className={cn("font-heading font-bold tracking-tight", styles.text)}>
        <span className="text-foreground">Pre</span>
        <span className="bg-gradient-to-r from-violet to-accent bg-clip-text text-transparent">
          pulse
        </span>
      </span>
    </span>
  );
}

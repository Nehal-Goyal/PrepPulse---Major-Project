import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: {
    box: "h-8 w-8 rounded-lg",
    svg: "h-4.5 w-4.5",
    text: "text-lg",
    gap: "gap-2",
  },
  md: {
    box: "h-9 w-9 rounded-xl",
    svg: "h-5 w-5",
    text: "text-xl",
    gap: "gap-2.5",
  },
  lg: {
    box: "h-12 w-12 rounded-2xl",
    svg: "h-6.5 w-6.5",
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
          "inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-primary via-violet to-accent text-primary-foreground shadow-sm ring-1 ring-primary/15",
          styles.box
        )}
        aria-hidden="true"
      >
        {/* Resume + Verified Checkmark Corporate Emblem */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={styles.svg}
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M7 3.75H13.5L17.25 7.5V19.25C17.25 19.9404 16.6904 20.5 16 20.5H7C6.30964 20.5 5.75 19.9404 5.75 19.25V5C5.75 4.30964 6.30964 3.75 7 3.75Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M13.25 3.75V7.75H17.25"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.75 11.25H13.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M8.75 14.75L10.75 16.75L14.5 13"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className={cn("font-heading font-bold tracking-tight leading-none", styles.text)}>
        <span className="text-primary">Prep</span>
        <span className="bg-gradient-to-r from-violet to-accent bg-clip-text text-transparent">
          Pulse
        </span>
      </span>
    </span>
  );
}

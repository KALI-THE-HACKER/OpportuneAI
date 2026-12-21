import { OPPORTUNE_LOGO_URL } from "@/components/shared/logo";
import { cn } from "@/lib/utils";

interface OpportuneLoaderProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

/**
 * Minimal, editorial loader built around OpportuneAI's actual logo.
 */
export function OpportuneLoader({
  label = "Loading workspace",
  fullScreen = false,
  className,
}: OpportuneLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "w-full flex flex-col items-center justify-center px-6 select-none",
        fullScreen
          ? "min-h-screen bg-background text-foreground"
          : "min-h-[calc(100vh-11rem)] py-16",
        className,
      )}
    >
      <div className="flex flex-col items-center gap-5">
        <img
          src={OPPORTUNE_LOGO_URL}
          alt="OpportuneAI"
          className="h-10 w-auto object-contain"
          style={{ animation: "opportune-breathe 2.4s ease-in-out infinite" }}
        />

        <div
          aria-hidden="true"
          className="w-28 h-[1.5px] rounded-full bg-border/80 overflow-hidden"
        >
          <div
            className="h-full w-10 rounded-full bg-foreground/75"
            style={{ animation: "opportune-bar 1.35s cubic-bezier(0.45, 0, 0.55, 1) infinite" }}
          />
        </div>

        {label && (
          <p className="text-[11px] font-medium tracking-wide text-muted-foreground">
            {label}
          </p>
        )}
      </div>
    </div>
  );
}

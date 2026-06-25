import { cn } from "@/lib/utils";
import { Feather } from "lucide-react";

export function Logo({
  className,
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative grid h-11 w-11 place-items-center rounded-xl bg-gradient-brand shadow-glow">
        <Feather className="h-5 w-5 text-white" strokeWidth={2.2} />
        <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/20" />
      </div>
      {showText && (
        <div className="leading-tight">
          <p className="text-[1.05rem] font-bold tracking-tight text-foreground">
            LexBlog AI
          </p>
          <p className="text-xs font-medium text-muted-foreground">
            AI Blog Generator
          </p>
        </div>
      )}
    </div>
  );
}

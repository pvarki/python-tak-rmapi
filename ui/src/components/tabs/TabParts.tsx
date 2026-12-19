import type { ReactNode } from "react";

/**
 * Props that make a tab's main action stand out. The page runs on Deploy
 * App's CSS, which has no ring or whitespace-normal classes: those go inline.
 */
export const MAIN_ACTION = {
  className:
    "h-auto min-h-12 w-full px-6 py-3 text-base font-semibold sm:w-auto",
  style: {
    whiteSpace: "normal",
    boxShadow:
      "0 0 0 2px var(--background), 0 0 0 4px color-mix(in oklab, var(--primary) 40%, transparent), 0 10px 15px -3px rgb(0 0 0 / 0.3)",
  },
} as const;

/** One numbered step of a platform tab. */
export function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 font-semibold">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
          {n}
        </span>
        {title}
      </h3>
      <div className="space-y-3 pl-8">{children}</div>
    </section>
  );
}

/** Another way to do it, or another app: quieter than the steps. */
export function Alternative({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
      <p className="font-medium text-foreground">{title}</p>
      {children}
    </section>
  );
}

import type { ReactNode } from "react";

export function Reveal({
  children,
  className = "",
  id,
  label,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  label?: string;
}) {
  return (
    <section
      className="overview-chapter"
      id={id}
      aria-label={label}
      tabIndex={id ? -1 : undefined}
    >
      <div data-studio-reveal data-scroll-reveal className={className}>
        {children}
      </div>
    </section>
  );
}

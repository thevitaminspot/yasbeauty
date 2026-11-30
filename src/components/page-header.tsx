import type { ReactNode } from "react";
import { Reveal } from "@/components/ui/reveal";
import { ui } from "@/lib/ui";

type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  titleMuted?: string;
  lede?: ReactNode;
  className?: string;
  align?: "left" | "center";
};

export function PageHeader({
  eyebrow,
  title,
  titleMuted,
  lede,
  className = "",
  align = "left",
}: PageHeaderProps) {
  return (
    <Reveal
      className={`${align === "center" ? "mx-auto max-w-2xl text-center" : ""} ${className}`}
    >
      <header>
        {eyebrow ? <p className={ui.eyebrow}>{eyebrow}</p> : null}
        <h1 className={`${ui.pageTitle} ${eyebrow ? "" : "mt-0"}`}>
          {title}
          {titleMuted ? (
            <>
              {" "}
              <span className={ui.titleMuted}>{titleMuted}</span>
            </>
          ) : null}
        </h1>
        {lede ? (
          <p className={`${ui.pageLede} ${align === "center" ? "mx-auto" : ""}`}>
            {lede}
          </p>
        ) : null}
      </header>
    </Reveal>
  );
}

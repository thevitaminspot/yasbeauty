"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Reveal } from "@/components/ui/reveal";
import { clientWork } from "@/lib/client-work";
import { ui } from "@/lib/ui";

const PREVIEW = 4;

export function HomeClients() {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? clientWork : clientWork.slice(0, PREVIEW);
  const hasMore = clientWork.length > PREVIEW;

  return (
    <section id="clients" className={ui.sectionPadSoft}>
      <div className={ui.sectionShell}>
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 className={ui.sectionTitle}>Client work</h2>

          <Link
            href="/book"
            className="inline-flex w-fit shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink transition hover:opacity-65"
          >
            <span>Book a chair</span>
            <span aria-hidden>→</span>
          </Link>
        </Reveal>

        <ul className="mt-10 grid grid-cols-2 gap-4 sm:mt-12 sm:gap-5 md:grid-cols-4">
          {visible.map((shot, index) => (
            <li key={shot.id}>
              <Reveal delay={Math.min(index, 7) * 45}>
                <figure className="group">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.05]">
                    <Image
                      src={shot.src}
                      alt={shot.alt}
                      fill
                      className="object-cover object-[50%_18%] transition duration-700 ease-out group-hover:scale-[1.04]"
                      sizes="(max-width:768px) 50vw, 25vw"
                    />
                  </div>
                  <figcaption className="mt-2.5 text-xs font-medium text-neutral-600">
                    {shot.treatment}
                  </figcaption>
                </figure>
              </Reveal>
            </li>
          ))}
        </ul>

        {hasMore ? (
          <div className="mt-10 flex justify-center sm:mt-12">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className={ui.btnSecondary}
              aria-expanded={expanded}
            >
              {expanded ? "Show less" : "See more"}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

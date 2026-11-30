import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { clientWork } from "@/lib/client-work";
import { ui } from "@/lib/ui";

/** Compact previous-client strip for services / studio pages. */
export function ClientWorkStrip({
  limit = 4,
}: {
  limit?: number;
}) {
  const shots = clientWork.slice(0, limit);

  return (
    <section className="mt-16 border-t border-line pt-14 sm:mt-24 sm:pt-20">
      <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className={ui.eyebrow}>Previous Clients</p>
          <h2 className={`${ui.sectionTitle} mt-4`}>
            Recent results,{" "}
            <span className={ui.titleMuted}>fresh & healed.</span>
          </h2>
        </div>
        <Link href="/#clients" className={`${ui.btnGhost} w-fit`}>
          See more →
        </Link>
      </Reveal>

      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-6">
        {shots.map((shot, index) => (
          <li key={shot.id}>
            <Reveal delay={Math.min(index, 5) * 40}>
              <figure className="group">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-paper-2">
                  <Image
                    src={shot.src}
                    alt={shot.alt}
                    fill
                    className="object-cover object-[50%_18%] transition-transform duration-500 group-hover:scale-[1.03]"
                    sizes="(max-width:640px) 50vw, (max-width:768px) 33vw, 16vw"
                  />
                </div>
                <figcaption className="mt-2 truncate text-xs font-medium text-muted">
                  {shot.treatment}
                </figcaption>
              </figure>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

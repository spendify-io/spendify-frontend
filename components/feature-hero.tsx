import Image from "next/image";
import { Button } from "@/components/ui/button";

/**
 * The blue-to-purple card the product pages open with. Both ends of the
 * gradient keep white text above WCAG AA contrast.
 */
export function FeatureHero({
  image,
  title,
  description,
  action,
  note,
}: {
  image: { src: string; width: number; height: number; alt: string };
  title: string;
  description: string;
  action: string;
  note: string;
}) {
  return (
    <section className="overflow-hidden rounded-3xl bg-linear-to-r from-[#2b6cb0] to-[#6b46c1] p-8 text-white shadow-xl sm:p-10 xl:p-14">
      <div className="flex flex-col items-center gap-10 lg:flex-row lg:gap-14">
        <Image
          src={image.src}
          width={image.width}
          height={image.height}
          alt={image.alt}
          preload
          className="h-auto w-full max-w-sm lg:max-w-md"
        />
        <div className="max-w-xl">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-3 text-white/90">{description}</p>
          <Button
            size="lg"
            disabled
            className="mt-8 h-10 bg-white px-5 text-[#2c5282] disabled:opacity-80"
          >
            {action}
          </Button>
          <p className="mt-2 text-sm text-white/80">{note}</p>
        </div>
      </div>
    </section>
  );
}

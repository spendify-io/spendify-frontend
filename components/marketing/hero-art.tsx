import Image from "next/image";
import { cn } from "@/lib/utils";

type Piece = {
  src: string;
  width: number;
  height: number;
  /** Position and size as a share of the square stage. */
  className: string;
  delay: number;
  /** Seconds per drift cycle; omit to keep the piece still. */
  drift?: number;
};

// The keypad plate is the base; the blue tiles settle onto and around it.
const pieces: Piece[] = [
  { src: "/assets/hero-plate.png", width: 577, height: 361, className: "left-[8%] top-[34%] w-[78%]", delay: 0.2 },
  { src: "/assets/hero-brick.png", width: 273, height: 174, className: "left-[30%] top-[22%] z-10 w-[40%]", delay: 0.45, drift: 7 },
  { src: "/assets/hero-payment.png", width: 174, height: 131, className: "left-[4%] top-[6%] z-20 w-[26%]", delay: 0.7, drift: 6 },
  { src: "/assets/hero-star.png", width: 346, height: 252, className: "left-[62%] top-[4%] z-20 w-[30%]", delay: 0.85, drift: 8 },
  { src: "/assets/hero-meter.png", width: 346, height: 252, className: "left-[56%] top-[64%] z-20 w-[32%]", delay: 1, drift: 6.5 },
];

/** Isometric money tiles that fall into place, then drift. Decorative. */
export function HeroArt({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("relative mx-auto aspect-square w-full max-w-[460px]", className)}
    >
      <div className="absolute inset-[18%] rounded-full bg-brand/25 blur-3xl" />
      {pieces.map((piece) => (
        <div
          key={piece.src}
          className={cn("absolute animate-fall-in", piece.className)}
          style={{ animationDelay: `${piece.delay}s` }}
        >
          <div
            className={piece.drift ? "animate-float" : undefined}
            style={
              piece.drift
                ? { animationDuration: `${piece.drift}s`, animationDelay: `${piece.delay + 1.2}s` }
                : undefined
            }
          >
            <Image
              src={piece.src}
              width={piece.width}
              height={piece.height}
              alt=""
              loading="eager"
              className="h-auto w-full select-none"
              draggable={false}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

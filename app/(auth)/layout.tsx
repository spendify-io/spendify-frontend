import { Wordmark } from "@/components/logo";
import { ModeToggle } from "@/components/mode-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12 sm:px-6">
      <ModeToggle className="absolute top-4 right-4" />
      <Wordmark className="[&_span]:text-xl [&_svg]:h-7" />
      {children}
    </main>
  );
}

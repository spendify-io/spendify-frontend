import { Wordmark } from "@/components/logo";
import { ModeToggle } from "@/components/mode-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-6 lg:px-10">
        <Wordmark />
        <ModeToggle />
      </header>
      <main className="flex flex-1 justify-center px-6 pt-8 pb-20 sm:pt-16">{children}</main>
    </div>
  );
}

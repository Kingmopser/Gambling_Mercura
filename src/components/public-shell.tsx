import Link from "next/link";
import { IconReceipt } from "./icons";

export function PublicShell({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="px-5 py-4 flex items-center justify-between max-w-md w-full mx-auto">
        <Link href="/" className="flex items-center gap-2 font-black tracking-widest uppercase">
          <IconReceipt /> Receipts
        </Link>
        <Link href="/login" className="text-sm font-bold underline">
          Anmelden
        </Link>
      </header>
      <main className="flex-1 px-5 pb-16 max-w-md w-full mx-auto">
        {title && <h1 className="text-3xl font-black mt-6 mb-6">{title}</h1>}
        {children}
      </main>
    </div>
  );
}

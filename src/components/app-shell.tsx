import Link from "next/link";
import { TabBar } from "./tabbar";
import { IconArrowLeft } from "./icons";

export function AppShell({
  children,
  title,
  back,
  action,
  tabs = true,
}: {
  children: React.ReactNode;
  title?: string;
  back?: string;
  action?: React.ReactNode;
  tabs?: boolean;
}) {
  return (
    <div className="min-h-dvh flex flex-col">
      {(title || back) && (
        <header className="px-5 pt-4 pb-2 max-w-md w-full mx-auto flex items-center gap-3">
          {back && (
            <Link href={back} className="btn btn-ghost -ml-3 px-2" aria-label="Zurück">
              <IconArrowLeft />
            </Link>
          )}
          {title && <h1 className="text-2xl font-black flex-1 truncate">{title}</h1>}
          {action}
        </header>
      )}
      <main className={`flex-1 px-5 max-w-md w-full mx-auto ${tabs ? "pb-28" : "pb-10"}`}>{children}</main>
      {tabs && <TabBar />}
    </div>
  );
}

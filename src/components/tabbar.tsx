"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconCards, IconChat, IconGear, IconReceipt, IconUser } from "./icons";

const TABS = [
  { href: "/discover", label: "Entdecken", Icon: IconCards },
  { href: "/matches", label: "Matches", Icon: IconChat },
  { href: "/receipts", label: "Belege", Icon: IconReceipt },
  { href: "/persona", label: "Persona", Icon: IconUser },
  { href: "/settings", label: "Mehr", Icon: IconGear },
];

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="tabbar" aria-label="Hauptnavigation">
      <ul className="grid grid-cols-5 max-w-md mx-auto">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <li key={href}>
              <Link href={href} className="tab" data-active={active} aria-current={active ? "page" : undefined}>
                <Icon />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConceptsHeader, type NavLinkItem } from "@concepts-run/kit/ui";

const NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/", label: "Overview" },
  { href: "/courses", label: "Curriculum" },
  { href: "/sandboxes", label: "Sandboxes" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <ConceptsHeader
      site="robotics"
      navLinks={NAV_LINKS}
      currentPath={pathname}
      LinkComponent={Link}
    />
  );
}

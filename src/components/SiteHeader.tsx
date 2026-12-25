"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConceptsHeader, type NavLinkItem } from "@concepts-run/kit/ui";

export function SiteHeader({ navLinks }: { navLinks: readonly NavLinkItem[] }) {
  const pathname = usePathname();
  return (
    <ConceptsHeader
      site="robotics"
      navLinks={navLinks}
      currentPath={pathname}
      LinkComponent={Link}
    />
  );
}

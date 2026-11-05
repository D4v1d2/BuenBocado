"use client";
import Link from "next/link";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
// Offline navigation uses full documents so the SW can serve cached HTML.
export function AppLink({ children, href, prefetch = false, ...props }) {
  const online = useOnlineStatus();
  if (!online)
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  return (
    <Link href={href} prefetch={prefetch} {...props}>
      {children}
    </Link>
  );
}

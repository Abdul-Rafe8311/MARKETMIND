import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Ends the session on every device, clears the cookies and returns to the home page. Works without JavaScript. */
export function SignOutButton({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <form action="/auth/signout" method="post" className={className}>
      <Button variant="outline" size={compact ? "sm" : "default"} className={cn(compact && "gap-1.5")}>
        <LogOut aria-hidden className={compact ? "size-4" : "size-5"} />
        Sign out
      </Button>
    </form>
  );
}

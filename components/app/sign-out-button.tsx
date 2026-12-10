import { Button } from "@/components/ui/button";

export function SignOutButton() {
  return (
    <form action="/auth/signout" method="post">
      <Button variant="outline">Sign out</Button>
    </form>
  );
}

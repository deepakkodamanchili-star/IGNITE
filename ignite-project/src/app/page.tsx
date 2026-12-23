import { Workspace } from "@/components/Workspace";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const hasClerkKeys = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes("replace_me")
  );

  return <Workspace clerkEnabled={hasClerkKeys} />;
}

import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] p-6">
      <SignUp fallbackRedirectUrl="/" />
    </div>
  );
}

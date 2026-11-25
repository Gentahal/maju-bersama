import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Daftar",
  description: "Daftar ke LIRA. Cukup nama panggilan, email, dan kata sandi.",
};

export default function DaftarPage() {
  return (
    <Suspense fallback={null}>
      <AuthForm mode="register" />
    </Suspense>
  );
}

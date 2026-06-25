import { Toaster } from "sonner";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthForm } from "@/components/auth/auth-form";
import { ProductShowcase } from "@/components/auth/showcase/product-showcase";
import { MobileShowcase } from "@/components/auth/showcase/mobile-showcase";

export default function AuthPage() {
  return (
    <div className="auth-scope">
      <AuthLayout
        form={
          <>
            <AuthForm />
            <MobileShowcase />
          </>
        }
        showcase={<ProductShowcase />}
      />
      <Toaster position="bottom-right" richColors />
    </div>
  );
}

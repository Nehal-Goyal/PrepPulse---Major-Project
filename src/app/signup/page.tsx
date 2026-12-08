"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Check, Circle } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { validatePassword, type PasswordStrengthLabel } from "@/lib/auth/password";
import { cn } from "@/lib/utils";

const strengthStyles: Record<
  PasswordStrengthLabel,
  { barWidth: string; barColor: string; textColor: string }
> = {
  Weak: { barWidth: "w-1/4", barColor: "bg-danger", textColor: "text-danger" },
  Fair: { barWidth: "w-2/4", barColor: "bg-warning", textColor: "text-warning" },
  Good: { barWidth: "w-3/4", barColor: "bg-primary", textColor: "text-primary" },
  Strong: { barWidth: "w-full", barColor: "bg-success", textColor: "text-success" },
};

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const passwordCheck = React.useMemo(
    () => validatePassword(password, { email, name }),
    [password, email, name]
  );

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const canSubmit = isValidEmail && passwordCheck.isValid && passwordsMatch && !loading;

  const strengthStyle = strengthStyles[passwordCheck.strength];

  const checklist = [
    { label: "8 to 64 characters", met: passwordCheck.rules.minLength && passwordCheck.rules.maxLength },
    { label: "Uppercase & lowercase letters", met: passwordCheck.rules.uppercase && passwordCheck.rules.lowercase },
    { label: "At least one number", met: passwordCheck.rules.number },
    { label: "At least one special character", met: passwordCheck.rules.special },
    { label: "No spaces", met: passwordCheck.rules.noSpaces },
    { label: "Does not include your name or email", met: passwordCheck.rules.noPersonalInfo },
    { label: "Not a common password", met: passwordCheck.rules.notCommon },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!isValidEmail) {
      setFieldErrors({ email: "Enter a valid email address." });
      return;
    }

    if (!passwordCheck.isValid) {
      setFieldErrors({ password: passwordCheck.errors[0] ?? "Invalid password." });
      return;
    }

    if (!passwordsMatch) {
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors && typeof data.fieldErrors === "object") {
          setFieldErrors(data.fieldErrors);
        }
        setFormError(data.error || "Unable to create account.");
        setLoading(false);
        return;
      }

      const loginResult = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (loginResult?.error) {
        router.push("/login");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex items-center justify-center px-4 py-12 sm:py-16">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center">
            <Logo size="lg" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Create your PrepPulse account</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">

                <div className="space-y-1.5">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="h-11"
                    aria-invalid={Boolean(fieldErrors.name)}
                  />
                  {fieldErrors.name && (
                    <p className="text-xs text-danger" role="alert">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="h-11"
                    aria-invalid={Boolean(fieldErrors.email)}
                  />
                  {email.trim().length > 0 && !isValidEmail && !fieldErrors.email && (
                    <p className="text-xs text-danger">
                      Enter a valid email address (for example name@example.com).
                    </p>
                  )}
                  {fieldErrors.email && (
                    <p className="text-xs text-danger" role="alert">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <PasswordInput
                    id="password"
                    autoComplete="new-password"
                    required
                    maxLength={64}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    aria-invalid={Boolean(fieldErrors.password)}
                  />
                  {fieldErrors.password && (
                    <p className="text-xs text-danger" role="alert">
                      {fieldErrors.password}
                    </p>
                  )}

                  {/* Strength Meter */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted">Password strength</span>
                      <span className={cn("font-semibold", strengthStyle.textColor)}>
                        {password.length === 0 ? "Weak" : passwordCheck.strength}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={cn(
                          "h-full transition-all duration-200",
                          password.length === 0 ? "w-0" : strengthStyle.barWidth,
                          strengthStyle.barColor
                        )}
                      />
                    </div>
                  </div>

                  {/* Live Rule Checklist */}
                  <ul className="space-y-1 pt-1 text-xs" aria-label="Password requirements">
                    {checklist.map((item) => (
                      <li
                        key={item.label}
                        className={cn(
                          "flex items-center gap-1.5",
                          item.met ? "text-success" : "text-muted"
                        )}
                      >
                        {item.met ? (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{item.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <PasswordInput
                    id="confirmPassword"
                    autoComplete="new-password"
                    required
                    maxLength={64}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  />
                  {fieldErrors.confirmPassword && (
                    <p className="text-xs text-danger" role="alert">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                  {confirmPassword.length > 0 && (
                    <p
                      className={cn(
                        "text-xs font-medium",
                        passwordsMatch ? "text-success" : "text-danger"
                      )}
                    >
                      {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                    </p>
                  )}
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger"
                  >
                    {formError}
                  </div>
                )}

                <Button type="submit" className="min-h-[44px] w-full" disabled={!canSubmit}>
                  {loading ? "Creating account..." : "Create account"}
                </Button>
              </form>

              <p className="mt-4 text-center text-sm text-muted">
                Already have an account?{" "}
                <Link href="/login" className="font-medium text-primary hover:underline">
                  Log in
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
}

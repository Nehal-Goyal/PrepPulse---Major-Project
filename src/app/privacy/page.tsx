import type { Metadata } from "next";
import Link from "next/link";
import { Lock, ShieldCheck, Trash2, Cpu } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "PrepPulse — Privacy",
  description:
    "Plain-language summary of what data PrepPulse stores, how files stay private, and how you can delete your account and data.",
};

export default function PrivacyPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 space-y-8">
        <div className="space-y-3">
          <Badge variant="default">Privacy Summary</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            How PrepPulse handles your data
          </h1>
          <p className="text-base text-muted">
            Your resume, experiences, and quiz results belong to you. Here is a plain-language
            summary of what we store and how it is protected.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <CardTitle>What data is stored</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted space-y-2">
              <p>Prepulse stores only the data needed for your account and readiness tracking:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Account details (name, email, and bcrypt-hashed password)</li>
                <li>Uploaded resume files and parsed resume claims</li>
                <li>Logged experiences, skills, and attached evidence links or files</li>
                <li>Quiz attempts, answers, and confidence scores</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-success-soft text-success">
                <Lock className="h-5 w-5" />
              </div>
              <CardTitle>Private files &amp; contact redaction</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted space-y-2">
              <p>
                Uploaded resumes and evidence files are stored in{" "}
                <strong className="text-foreground">private</strong> storage buckets with no
                public access. Only you can open your files through short-lived signed links
                generated on the server.
              </p>
              <p>
                Email addresses and phone numbers are stripped from parsed resume text before
                saving.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-warning-soft text-warning">
                <Cpu className="h-5 w-5" />
              </div>
              <CardTitle>Zero external AI services</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted">
              Nothing you upload or write is sent to external LLM or paid AI APIs. Resume parsing,
              quiz generation, and scoring run deterministically using our built-in rules and
              question bank.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-danger-soft text-danger">
                <Trash2 className="h-5 w-5" />
              </div>
              <CardTitle>Delete all your data anytime</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted">
              <p>
                Signed-in users can permanently delete their account, database records, and all
                uploaded files in storage at any time from the Settings page.
              </p>
              <Link href="/settings">
                <Button variant="outline" size="sm" className="min-h-[44px]">
                  Go to Settings
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
}

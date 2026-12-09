import type { Metadata } from "next";
import { GitBranch, Mail, Users, School } from "lucide-react";
import { AdaptiveLayout } from "@/components/layout/adaptive-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "PrepPulse — Contact",
  description:
    "Project and team details for PrepPulse, built by B.Tech CSE students at JECRC University, Jaipur.",
};

export default async function ContactPage() {
  return (
    <AdaptiveLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 space-y-8">
        <div className="space-y-3">
          <Badge variant="default">Contact &amp; Team</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Get in touch with the PrepPulse team
          </h1>
          <p className="text-base text-muted">
            Questions, feedback, or project inquiries? Reach out using the details below.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Users className="h-5 w-5" />
              </div>
              <CardTitle>Project Team</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-sm text-foreground">
                {siteConfig.teamMembers.map((member) => (
                  <li key={member} className="rounded-lg bg-surface-muted px-3 py-2 font-medium">
                    {member}
                  </li>
                ))}
              </ul>
              <p className="flex items-center gap-2 text-sm text-muted">
                <School className="h-4 w-4 shrink-0 text-primary" />
                <span>{siteConfig.institution}</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-success-soft text-success">
                <Mail className="h-5 w-5" />
              </div>
              <CardTitle>Direct Links</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted">
                Use our team email address or visit the project repository on GitHub.
              </p>

              <div className="flex flex-col gap-3">
                <a href={`mailto:${siteConfig.contactEmail}`}>
                  <Button className="min-h-[44px] w-full gap-2">
                    <Mail className="h-4 w-4" />
                    Email us
                  </Button>
                </a>

                <a
                  href={siteConfig.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline" className="min-h-[44px] w-full gap-2">
                    <GitBranch className="h-4 w-4" />
                    View on GitHub
                  </Button>
                </a>
              </div>

              <p className="text-xs text-muted break-all">
                Email: {siteConfig.contactEmail}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdaptiveLayout>
  );
}

import Link from "next/link";
import { auth } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div>
      <PageHeader
        title={`Welcome, ${session?.user?.name || "Student"}`}
        description="Track your readiness score, resume claims, and verified experience evidence."
        actionLabel="Upload resume"
        actionHref="/resume"
      />

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Readiness Score</CardTitle>
            <CardDescription>Explainable score based on quizzes &amp; evidence</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">—</p>
            <Badge variant="neutral" className="mt-2">
              Available in Phase 4
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Experiences &amp; Evidence</CardTitle>
            <CardDescription>Projects, internships, and proof links</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted">
              Log your real work and attach GitHub, demo, or file evidence.
            </p>
            <Link href="/experiences">
              <Button variant="outline" size="sm">
                Go to Experiences
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Knowledge Check</CardTitle>
            <CardDescription>Quiz yourself on your claimed skills</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted">
              Verify what you can explain before interviews.
            </p>
            <Link href="/check">
              <Button variant="outline" size="sm">
                Go to Check
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

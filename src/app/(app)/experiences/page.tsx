import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ExperiencesPage() {
  return (
    <div>
      <PageHeader
        title="Experiences"
        description="Log projects, internships, hackathons, and certifications with verifiable evidence."
        actionLabel="Go to Dashboard"
        actionHref="/dashboard"
      />
      <Card>
        <CardHeader>
          <CardTitle>Experience &amp; Evidence Log</CardTitle>
          <CardDescription>Structured contributions and proof links or files</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Badge variant="neutral">Coming in Phase 1</Badge>
          <p className="text-sm text-muted">
            Add experiences with your first-person contribution, skills used, and evidence links or
            private file uploads.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

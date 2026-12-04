import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ResumePage() {
  return (
    <div>
      <PageHeader
        title="Resume"
        description="Upload your PDF or DOCX resume to extract skills, projects, and claims."
        actionLabel="Go to Dashboard"
        actionHref="/dashboard"
      />
      <Card>
        <CardHeader>
          <CardTitle>Resume Upload &amp; Parsing</CardTitle>
          <CardDescription>Rule-based extraction without runtime AI</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Badge variant="neutral">Coming in Phase 2</Badge>
          <p className="text-sm text-muted">
            You will be able to upload a PDF or DOCX resume (max 4 MB), review extracted claims,
            and convert projects or internships into documented experiences.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

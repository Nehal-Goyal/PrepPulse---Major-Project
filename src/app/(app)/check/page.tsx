import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function CheckPage() {
  return (
    <div>
      <PageHeader
        title="Knowledge Check"
        description="Test your understanding of the skills and projects claimed on your resume."
        actionLabel="Go to Dashboard"
        actionHref="/dashboard"
      />
      <Card>
        <CardHeader>
          <CardTitle>Quiz Setup</CardTitle>
          <CardDescription>MCQs and self-rated project explanations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Badge variant="neutral">Coming in Phase 3</Badge>
          <p className="text-sm text-muted">
            Choose a scope (whole resume, single skill, or project), difficulty, and question count
            to evaluate your readiness.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

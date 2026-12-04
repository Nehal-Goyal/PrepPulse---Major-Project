import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SkillsPage() {
  return (
    <div>
      <PageHeader
        title="Skills"
        description="View how your claimed skills map to documented experiences, evidence, and quiz confidence."
        actionLabel="Go to Dashboard"
        actionHref="/dashboard"
      />
      <Card>
        <CardHeader>
          <CardTitle>Skill-to-Evidence Map</CardTitle>
          <CardDescription>Claimed vs. evidenced skills</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Badge variant="neutral">Coming in Phase 4</Badge>
          <p className="text-sm text-muted">
            This table will show each skill, how many experiences use it, evidence count, quiz
            confidence, and overall status.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

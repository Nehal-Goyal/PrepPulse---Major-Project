import { auth } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function ProfilePage() {
  const session = await auth();

  return (
    <div>
      <PageHeader
        title="Profile"
        description="Your read-only, evidence-based student profile."
        actionLabel="Account Settings"
        actionHref="/settings"
      />
      <Card>
        <CardHeader>
          <CardTitle>{session?.user?.name || "Student"}</CardTitle>
          <CardDescription>{session?.user?.email}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Badge variant="neutral">Full Evidence Profile in Phase 1</Badge>
          <p className="text-sm text-muted">
            Once you add experiences and evidence, they will be summarized here grouped by type.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

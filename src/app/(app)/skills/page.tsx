import { auth } from "@/lib/auth";
import { getUserAnalytics } from "@/lib/scoring/user-analytics";
import { SkillsClient } from "@/components/skills/skills-client";

export default async function SkillsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const data = await getUserAnalytics(userId);
  return <SkillsClient skills={data.skills} />;
}

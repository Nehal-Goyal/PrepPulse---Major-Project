import { auth } from "@/lib/auth";
import { getUserAnalytics } from "@/lib/scoring/user-analytics";
import { GapsClient } from "@/components/gaps/gaps-client";

export default async function GapsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const data = await getUserAnalytics(userId);
  return <GapsClient data={data} />;
}

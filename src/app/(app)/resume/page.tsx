import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ResumeClient, type SerializedResume } from "@/components/resume/resume-client";

export default async function ResumePage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const rows = await prisma.resume.findMany({
    where: { userId },
    include: {
      claims: {
        include: { skill: true },
        orderBy: { id: "asc" },
      },
    },
    orderBy: { uploadedAt: "desc" },
  });

  const initialResumes: SerializedResume[] = rows.map((r) => ({
    id: r.id,
    fileUrl: r.fileUrl,
    rawText: r.rawText,
    status: r.status,
    uploadedAt: r.uploadedAt.toISOString(),
    claims: r.claims.map((c) => ({
      id: c.id,
      claimType: c.claimType,
      text: c.text,
      skillId: c.skillId,
      skill: c.skill
        ? { id: c.skill.id, name: c.skill.name, category: c.skill.category }
        : null,
    })),
  }));

  return <ResumeClient initialResumes={initialResumes} />;
}

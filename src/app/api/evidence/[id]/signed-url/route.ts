import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSignedStorageUrl } from "@/lib/supabase";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const evidence = await prisma.evidence.findFirst({
    where: {
      id,
      experience: {
        userId: session.user.id,
      },
    },
    select: {
      id: true,
      kind: true,
      url: true,
    },
  });

  if (!evidence) {
    return NextResponse.json({ error: "Evidence not found" }, { status: 404 });
  }

  if (evidence.kind !== "FILE") {
    return NextResponse.json({ url: evidence.url });
  }

  try {
    const signedUrl = await createSignedStorageUrl(evidence.url, 60);
    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error("Signed URL error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to generate signed URL";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

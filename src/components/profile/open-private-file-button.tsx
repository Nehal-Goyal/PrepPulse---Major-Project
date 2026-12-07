"use client";

import * as React from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OpenPrivateFileButton({
  evidenceId,
  label,
}: {
  evidenceId: string;
  label: string;
}) {
  const [loading, setLoading] = React.useState(false);

  const handleOpen = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/evidence/${evidenceId}/signed-url`);
      const data = await res.json();
      if (res.ok && data.url) {
        window.open(data.url, "_blank", "noopener,noreferrer");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleOpen}
      disabled={loading}
      className="h-7 gap-1 px-2 text-xs text-primary"
      aria-label={`Open private file ${label}`}
    >
      <span>{loading ? "Opening..." : "Open file"}</span>
      <ExternalLink className="h-3 w-3" />
    </Button>
  );
}

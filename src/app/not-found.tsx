import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-xl items-center justify-center px-4 py-16">
        <Card className="w-full text-center">
          <CardContent className="space-y-4 pt-8 pb-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <FileQuestion className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Page not found</h1>
            <p className="text-sm text-muted">
              The page you are looking for does not exist or has been moved.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/">
                <Button variant="outline" className="min-h-[44px]">
                  Go home
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button className="min-h-[44px]">Open Dashboard</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}

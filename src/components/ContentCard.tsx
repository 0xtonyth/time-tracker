import { ReactNode } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ContentCardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export default function ContentCard({
  title,
  children,
  className = "",
}: ContentCardProps) {
  return (
    <Card className={cn("transition-shadow hover:shadow-md", className)}>
      {title ? (
        <>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">{title}</CardTitle>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </>
      ) : (
        <CardContent>{children}</CardContent>
      )}
    </Card>
  );
}

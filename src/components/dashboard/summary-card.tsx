import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReactNode } from "react";

interface SummaryCardProps {
  title: string;
  value: string;
  icon: ReactNode;
}

export function SummaryCard({ title, value, icon }: SummaryCardProps) {
  return (
    <Card className="rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 hover:border-primary/50 bg-card/50 hover:bg-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="w-7 h-7 text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold font-headline truncate" title={value}>{value}</div>
      </CardContent>
    </Card>
  );
}

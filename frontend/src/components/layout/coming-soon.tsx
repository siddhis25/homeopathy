import { Construction } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";

export default function ComingSoon({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      <EmptyState icon={Construction} title={`${title} is being built`} description="This module is part of the next HomeoGuide update." />
    </div>
  );
}

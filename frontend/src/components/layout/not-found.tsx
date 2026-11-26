import { Compass } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export function NotFound() {
  const navigate = useNavigate();
  return <EmptyState icon={Compass} title="Page not found" description="The page you're looking for doesn't exist or has moved." action={<Button onClick={() => navigate("/")}>Go to dashboard</Button>} />;
}

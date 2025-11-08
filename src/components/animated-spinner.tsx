import { LoaderIcon } from "lucide-react";

interface AnimatedSpinnerProps {
  message?: string;
  placeholder?: string;
}

const AnimatedSpinner = ({ 
  message = "Please wait...", 
  placeholder = "Processing..." 
}: AnimatedSpinnerProps) => (
  <div className="flex items-center gap-3 p-4 border rounded-lg bg-background">
    <LoaderIcon className="h-4 w-4 animate-spin text-primary" />
    <div className="flex flex-col">
      <span className="text-sm font-medium">{placeholder}</span>
      <span className="text-xs text-muted-foreground">{message}</span>
    </div>
  </div>
);

export default AnimatedSpinner;
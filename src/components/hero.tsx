import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function Hero() {
  return (
    <div className="min-h-screen flex items-center sm:items-center justify-center p-4 sm:p-6 pt-20 sm:pt-6">
      <Card className="max-w-md w-full border-0 shadow-none">
        <CardContent className="p-4 sm:p-6 md:p-8 text-center space-y-4 sm:space-y-6">
          
          <Avatar className="mx-auto w-24 h-24 sm:w-32 sm:h-32">
            <AvatarFallback className="text-5xl sm:text-6xl">🧬</AvatarFallback>
          </Avatar>
          
          <div className="space-y-1 sm:space-y-2">
            <h1 className="text-2xl sm:text-3xl font-light">DNA Analysis</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Upload. Analyze. Understand.</p>
          </div>
          
          <Separator className="hidden sm:block" />
          
          <Button asChild className="w-full">
            <Link href="/dashboard">Start Analysis</Link>
          </Button>
          
          <div className="hidden sm:flex justify-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">23andMe</Badge>
            <Badge variant="outline" className="text-xs">AncestryDNA</Badge>
          </div>
          
        </CardContent>
      </Card>
    </div>
  );
}

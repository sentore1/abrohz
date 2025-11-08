import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function Hero() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="max-w-md border-0 shadow-none">
        <CardContent className="p-8 text-center space-y-6">
          
          <Avatar className="mx-auto w-16 h-16">
            <AvatarFallback className="text-2xl">🧬</AvatarFallback>
          </Avatar>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-light">DNA Analysis</h1>
            <p className="text-muted-foreground">Upload. Analyze. Understand.</p>
          </div>
          
          <Separator />
          
          <Button asChild className="w-full">
            <Link href="/dashboard">Start Analysis</Link>
          </Button>
          
          <div className="flex justify-center gap-2">
            <Badge variant="outline" className="text-xs">23andMe</Badge>
            <Badge variant="outline" className="text-xs">AncestryDNA</Badge>
          </div>
          
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dna, ArrowLeft, Copy } from "lucide-react";

type SharedProject = {
  name: string;
  sequence: string;
  parts: any[];
  outcome: any;
};

export default function SharedPlaygroundPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<SharedProject | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const encodedData = params.data as string;
      let decodedData: string;
      
      // Try to detect if it's base64 (old format) or URI encoded (new format)
      // Base64 typically contains only alphanumeric, +, /, and = characters
      const isBase64 = /^[A-Za-z0-9+/=]+$/.test(encodedData);
      
      if (isBase64) {
        // Old format: base64 encoded
        decodedData = atob(encodedData);
      } else {
        // New format: URI encoded
        decodedData = decodeURIComponent(encodedData);
      }
      
      const projectData = JSON.parse(decodedData);
      setProject(projectData);
    } catch (err) {
      console.error("Error decoding shared project:", err);
      setError("Invalid or corrupted share link");
    }
  }, [params.data]);

  const copySequence = () => {
    if (project?.sequence) {
      navigator.clipboard.writeText(project.sequence);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <Dna className="h-5 w-5" />
              Error Loading Shared Project
            </CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push("/dashboard/dna-playground")} className="w-full">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go to DNA Playground
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-primary border-r-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="4-DNA" className="h-8 w-auto" />
            <div>
              <h1 className="text-2xl font-bold">Shared DNA Project</h1>
              <p className="text-sm text-muted-foreground">View-only mode</p>
            </div>
          </div>
          <Button onClick={() => router.push("/dashboard/dna-playground")} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Open in Playground
          </Button>
        </div>

        {/* Project Details */}
        <Card>
          <CardHeader>
            <CardTitle>{project.name}</CardTitle>
            <CardDescription>
              Sequence length: {project.sequence.length} base pairs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Sequence Display */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium">DNA Sequence</label>
                <Button onClick={copySequence} variant="ghost" size="sm">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy
                </Button>
              </div>
              <div className="bg-muted p-4 rounded-md font-mono text-sm break-all">
                {project.sequence}
              </div>
            </div>

            {/* Parts */}
            {project.parts && project.parts.length > 0 && (
              <div>
                <label className="text-sm font-medium mb-2 block">DNA Parts</label>
                <div className="space-y-2">
                  {project.parts.map((part: any, index: number) => (
                    <div key={index} className="bg-muted p-3 rounded-md">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{part.name || `Part ${index + 1}`}</span>
                        <span className="text-xs text-muted-foreground">
                          {part.type || "Unknown type"}
                        </span>
                      </div>
                      {part.sequence && (
                        <div className="mt-2 font-mono text-xs break-all text-muted-foreground">
                          {part.sequence}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Outcome */}
            {project.outcome && (
              <div>
                <label className="text-sm font-medium mb-2 block">Biological Outcome</label>
                <div className="bg-muted p-4 rounded-md">
                  <pre className="text-sm whitespace-pre-wrap">
                    {JSON.stringify(project.outcome, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Call to Action */}
        <Card className="bg-white border">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <h3 className="font-semibold">Want to edit this project?</h3>
              <p className="text-sm text-muted-foreground">
                Open it in the DNA Playground to make changes, run simulations, and explore more features.
              </p>
              <Button onClick={() => router.push("/dashboard/dna-playground")} className="w-full sm:w-auto">
                Open in DNA Playground
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

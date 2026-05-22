"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Dna, Upload, FileText, X, Check, Loader2 } from "lucide-react";
import { useToast } from "./ui/use-toast";
import { useRouter } from "next/navigation";

const readFileAsText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + " bytes";
  else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  else return (bytes / 1048576).toFixed(1) + " MB";
};

export default function DnaUpload({ onUploadSuccess }: { onUploadSuccess?: () => void } = {}) {
  const [isUploading, setIsUploading] = useState(false);
  const [isUploaded, setIsUploaded] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [variantCount, setVariantCount] = useState<number>(0);
  const [estimatedBatches, setEstimatedBatches] = useState<number>(0);
  const { toast } = useToast();
  const router = useRouter();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSize(formatFileSize(file.size));
    setIsUploading(true);
    setUploadError(null);

    // Read file as text using promise
    readFileAsText(file)
      .then((fileContent) => {
        // Count variants and estimate batches
        const lines = fileContent.trim().split("\n");
        const dataLines = lines.slice(1); // Skip header
        const variantCount = dataLines.length;
        const batchSize = 50; // Match optimized API batch size
        const batchCount = Math.ceil(variantCount / batchSize);

        setVariantCount(variantCount);
        setEstimatedBatches(batchCount);

        console.log(
          `Uploading ${variantCount} variants, estimated ${batchCount} batches of ${batchSize} variants each`,
        );

        // Send the file content to the API for analysis
        return fetch("/api/analyze-dna", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ fileContent }),
        });
      })
      .then((response) => {
        if (!response.ok) {
          return response.json().then((data) => {
            throw new Error(data.error || "Failed to analyze DNA data");
          });
        }
        return response.json();
      })
      .then((data) => {
        setIsUploaded(true);
        toast({
          title: "Upload successful",
          description: `Your DNA data (${variantCount} variants) has been uploaded and is being processed in ${estimatedBatches} batches. This may take ${Math.ceil(estimatedBatches * 0.5)} minutes.`,
        });

        // Show success state briefly, then close dialog
        if (onUploadSuccess) {
          setTimeout(() => {
            onUploadSuccess();
          }, 2000);
        } else {
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        }
      })
      .catch((error) => {
        console.error("Error uploading DNA file:", error);
        setUploadError(error.message);
        toast({
          title: "Upload failed",
          description: error.message,
          variant: "destructive",
        });
      })
      .finally(() => {
        setIsUploading(false);
      });
  };

  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center gap-2 mb-3">
        <h3 className="font-medium">Upload DNA Data</h3>
      </div>
      
      {isUploaded ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Check className="h-4 w-4 text-green-600" />
            <span>Upload Complete</span>
          </div>
          <div className="text-xs text-muted-foreground">
            Processing {variantCount} variants in {estimatedBatches} batches
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-sm text-muted-foreground">
            Support: 23andMe, AncestryDNA, MyHeritage (TXT format)
          </div>
          
          <label
            htmlFor="dna-file"
            className={`flex items-center justify-center w-full h-20 border-2 border-dashed rounded cursor-pointer ${isUploading ? "bg-muted/50" : "hover:bg-muted/50"}`}
          >
            {isUploading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Processing...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4" />
                <span className="text-sm">Click to upload TXT file</span>
              </div>
            )}
            <input
              id="dna-file"
              type="file"
              className="hidden"
              accept=".txt"
              onChange={handleFileUpload}
              disabled={isUploading}
            />
          </label>
          
          {uploadError && (
            <div className="text-xs text-red-600 flex items-center gap-1">
              <X className="h-3 w-3" />
              {uploadError}
            </div>
          )}
          
          {fileName && !isUploaded && !isUploading && (
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <FileText className="h-3 w-3" />
              {fileName} ({fileSize})
            </div>
          )}
        </div>
      )}
    </div>
  );
}

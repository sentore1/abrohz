"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExperimentsSkeleton } from "@/components/experiments-skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

import { Trash2, Eye, Search, Beaker } from "lucide-react";

export default function ExperimentsPage() {
  const [loading, setLoading] = useState(true);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setTimeout(() => {
      const saved = localStorage.getItem('dna_uploads') || '[]';
      const data = JSON.parse(saved).filter((item: any) => item.type === 'playground_result');
      setExperiments(data);
      setLoading(false);
    }, 500);
  }, []);

  if (loading) {
    return <ExperimentsSkeleton />
  }

  const filteredExperiments = experiments.filter(exp => 
    exp.filename.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const deleteExperiment = (id: string) => {
    const updated = experiments.filter(exp => exp.id !== id);
    setExperiments(updated);
    
    const allData = JSON.parse(localStorage.getItem('dna_uploads') || '[]');
    const filtered = allData.filter((item: any) => item.id !== id);
    localStorage.setItem('dna_uploads', JSON.stringify(filtered));
  };

  const loadInPlayground = (exp: any) => {
    localStorage.setItem('playground_load', JSON.stringify(exp));
    window.open('/dashboard/dna-playground', '_blank');
  };

  return (
    <div className="flex flex-1 flex-col gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
            <h1 className="text-base sm:text-lg font-medium">Experiment History</h1>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Search className="w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search experiments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-64 text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:gap-4">
            {filteredExperiments.map((exp) => (
              <Card key={exp.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{exp.filename}</CardTitle>
                    <div className="flex gap-2">
                      <Badge variant="outline">{exp.sequence?.length || 0}bp</Badge>
                      <Badge variant="secondary">{exp.parts?.length || 0} parts</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                    <div>
                      <h4 className="text-sm sm:text-base font-medium mb-2">Analysis Results</h4>
                      <div className="text-xs sm:text-sm space-y-1">
                        <div>GC Content: {exp.analysis?.gcContent}%</div>
                        <div>ORFs: {exp.analysis?.orfs?.length || 0}</div>
                        <div>Quality: {exp.analysis?.quality || 'Unknown'}</div>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-medium mb-2">Genetic Parts</h4>
                      <div className="flex flex-wrap gap-1">
                        {exp.parts?.map((part: any, i: number) => (
                          <Badge key={i} style={{ backgroundColor: part.color, color: 'white' }}>
                            {part.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-sm sm:text-base font-medium mb-2">Actions</h4>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button size="sm" onClick={() => loadInPlayground(exp)}>
                          <Eye className="w-4 h-4 mr-1" />
                          Load
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => deleteExperiment(exp.id)}>
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 text-xs text-gray-500">
                    Created: {new Date(exp.timestamp).toLocaleString()}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredExperiments.length === 0 && (
            <Card className="p-8 text-center">
              <div className="text-gray-500">
                <Beaker className="w-8 h-8 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-medium mb-2">No experiments yet</h3>
                <p>Start experimenting in the DNA Playground to see your history here.</p>
                <Button className="mt-4" onClick={() => window.open('/dashboard/dna-playground', '_blank')}>
                  Go to Playground
                </Button>
              </div>
            </Card>
          )}
    </div>
  );
}
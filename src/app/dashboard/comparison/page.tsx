"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ComparisonSkeleton } from "@/components/comparison-skeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

import { ArrowLeftRight, BarChart3 } from "lucide-react";

export default function ComparisonPage() {
  const [loading, setLoading] = useState(true);
  const [sequence1, setSequence1] = useState('');
  const [sequence2, setSequence2] = useState('');
  const [comparison, setComparison] = useState<any>(null);

  useEffect(() => {
    setTimeout(() => setLoading(false), 500);
  }, []);

  if (loading) {
    return <ComparisonSkeleton />
  }

  const compareSequences = () => {
    const seq1 = sequence1.toUpperCase().replace(/[^ATGC]/g, '');
    const seq2 = sequence2.toUpperCase().replace(/[^ATGC]/g, '');
    
    let matches = 0;
    let mismatches = 0;
    const maxLength = Math.max(seq1.length, seq2.length);
    const alignment = [];
    
    for (let i = 0; i < maxLength; i++) {
      const base1 = seq1[i] || '-';
      const base2 = seq2[i] || '-';
      
      if (base1 === base2 && base1 !== '-') {
        matches++;
        alignment.push({ pos: i, base1, base2, match: true });
      } else {
        mismatches++;
        alignment.push({ pos: i, base1, base2, match: false });
      }
    }
    
    const similarity = ((matches / maxLength) * 100).toFixed(1);
    
    setComparison({
      similarity,
      matches,
      mismatches,
      alignment: alignment.slice(0, 200), // Show first 200 positions
      seq1Length: seq1.length,
      seq2Length: seq2.length
    });
  };

  const loadFromPlayground = () => {
    const saved = localStorage.getItem('dna_uploads') || '[]';
    const experiments = JSON.parse(saved).filter((item: any) => item.type === 'playground_result');
    
    if (experiments.length >= 2) {
      setSequence1(experiments[0].sequence || '');
      setSequence2(experiments[1].sequence || '');
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
            <h1 className="text-base sm:text-lg font-medium">Sequence Comparison</h1>
            <Button onClick={loadFromPlayground} variant="outline" size="sm" className="text-xs sm:text-sm w-full sm:w-auto">
              Load from Experiments
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Sequence 1</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={sequence1}
                  onChange={(e) => setSequence1(e.target.value)}
                  placeholder="Paste first DNA sequence..."
                  className="font-mono text-xs sm:text-sm"
                  rows={6}
                />
                <div className="mt-2 text-sm text-gray-500">
                  Length: {sequence1.replace(/[^ATGC]/gi, '').length} bp
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sequence 2</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={sequence2}
                  onChange={(e) => setSequence2(e.target.value)}
                  placeholder="Paste second DNA sequence..."
                  className="font-mono"
                  rows={8}
                />
                <div className="mt-2 text-sm text-gray-500">
                  Length: {sequence2.replace(/[^ATGC]/gi, '').length} bp
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-center">
            <Button onClick={compareSequences} disabled={!sequence1 || !sequence2}>
              <ArrowLeftRight className="w-4 h-4 mr-2" />
              Compare Sequences
            </Button>
          </div>

          {comparison && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Comparison Results
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <div className="text-center">
                    <div className="text-xl sm:text-2xl font-bold text-green-600">{comparison.similarity}%</div>
                    <div className="text-xs sm:text-sm text-gray-600">Similarity</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{comparison.matches}</div>
                    <div className="text-sm text-gray-600">Matches</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">{comparison.mismatches}</div>
                    <div className="text-sm text-gray-600">Mismatches</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{Math.abs(comparison.seq1Length - comparison.seq2Length)}</div>
                    <div className="text-sm text-gray-600">Length Diff</div>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm sm:text-base font-medium mb-2">Alignment Preview (first 200 positions)</h4>
                  <div className="font-mono text-[10px] sm:text-xs bg-gray-50 p-2 sm:p-3 rounded overflow-x-auto">
                    <div className="mb-1">
                      {comparison.alignment.map((pos: any, i: number) => (
                        <span key={i} className={pos.match ? 'text-green-600' : 'text-red-600'}>
                          {pos.base1}
                        </span>
                      ))}
                    </div>
                    <div>
                      {comparison.alignment.map((pos: any, i: number) => (
                        <span key={i} className={pos.match ? 'text-green-600' : 'text-red-600'}>
                          {pos.base2}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    Green: matches, Red: mismatches/gaps
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
    </div>
  );
}
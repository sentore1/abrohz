"use client";

import { useState, useEffect } from "react";
import DNACanvas from "@/components/dna-canvas";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronDown, ChevronUp, Dna, Calculator, Download, Share2, Scissors, Zap, BarChart3, FileText, Atom, Play, Square, Shield, CheckSquare, Trash2, Archive, FolderOpen } from "lucide-react";
import { ButtonGroup } from "@/components/ui/button-group";


export default function DNAPlayground() {
  const [showInstructions, setShowInstructions] = useState(false);
  const [customSequence, setCustomSequence] = useState("ATCGATCGATCG");
  const [mutationPosition, setMutationPosition] = useState(0);
  const [mutationBase, setMutationBase] = useState("A");
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [selectedTool, setSelectedTool] = useState("sequence");
  const [geneticParts, setGeneticParts] = useState<Array<{id: string, type: string, name: string, sequence: string, position: number, color: string}>>([]);
  const [draggedPart, setDraggedPart] = useState<any>(null);
  const [biologicalOutcome, setBiologicalOutcome] = useState<any>(null);
  const [projectName, setProjectName] = useState("My DNA Project");
  const [isSharing, setIsSharing] = useState(false);
  const [partSearch, setPartSearch] = useState('');
  const [showPartDetails, setShowPartDetails] = useState<string | null>(null);
  const [sequenceHistory, setSequenceHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [uploadedData, setUploadedData] = useState<any[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<string>('');
  const [collaborators, setCollaborators] = useState<string[]>([]);
  const [shareCode, setShareCode] = useState<string>('');
  const [liveMode, setLiveMode] = useState(false);

  // Load data from localStorage (dashboard uploads)
  useEffect(() => {
    const savedData = localStorage.getItem('dna_uploads');
    if (savedData) {
      setUploadedData(JSON.parse(savedData));
    }
  }, []);

  const bases = ["A", "T", "G", "C"];
  const restrictionEnzymes = [
    { name: "EcoRI", sequence: "GAATTC", cut: "G^AATTC" },
    { name: "BamHI", sequence: "GGATCC", cut: "G^GATCC" },
    { name: "HindIII", sequence: "AAGCTT", cut: "A^AGCTT" },
  ];

  const translateDNA = (sequence: string) => {
    const codonTable: Record<string, string> = {
      'TTT': 'F', 'TTC': 'F', 'TTA': 'L', 'TTG': 'L',
      'TCT': 'S', 'TCC': 'S', 'TCA': 'S', 'TCG': 'S',
      'TAT': 'Y', 'TAC': 'Y', 'TAA': '*', 'TAG': '*',
      'TGT': 'C', 'TGC': 'C', 'TGA': '*', 'TGG': 'W',
      'CTT': 'L', 'CTC': 'L', 'CTA': 'L', 'CTG': 'L',
      'CCT': 'P', 'CCC': 'P', 'CCA': 'P', 'CCG': 'P',
      'CAT': 'H', 'CAC': 'H', 'CAA': 'Q', 'CAG': 'Q',
      'CGT': 'R', 'CGC': 'R', 'CGA': 'R', 'CGG': 'R',
      'ATT': 'I', 'ATC': 'I', 'ATA': 'I', 'ATG': 'M',
      'ACT': 'T', 'ACC': 'T', 'ACA': 'T', 'ACG': 'T',
      'AAT': 'N', 'AAC': 'N', 'AAA': 'K', 'AAG': 'K',
      'AGT': 'S', 'AGC': 'S', 'AGA': 'R', 'AGG': 'R',
      'GTT': 'V', 'GTC': 'V', 'GTA': 'V', 'GTG': 'V',
      'GCT': 'A', 'GCC': 'A', 'GCA': 'A', 'GCG': 'A',
      'GAT': 'D', 'GAC': 'D', 'GAA': 'E', 'GAG': 'E',
      'GGT': 'G', 'GGC': 'G', 'GGA': 'G', 'GGG': 'G'
    };
    
    let protein = '';
    for (let i = 0; i < sequence.length - 2; i += 3) {
      const codon = sequence.slice(i, i + 3);
      protein += codonTable[codon] || 'X';
    }
    return protein;
  };

  const findORFs = (sequence: string) => {
    const orfs = [];
    for (let frame = 0; frame < 3; frame++) {
      for (let i = frame; i < sequence.length - 2; i += 3) {
        if (sequence.slice(i, i + 3) === 'ATG') {
          for (let j = i + 3; j < sequence.length - 2; j += 3) {
            const codon = sequence.slice(j, j + 3);
            if (['TAA', 'TAG', 'TGA'].includes(codon)) {
              orfs.push({start: i, end: j + 3, frame: frame + 1, length: j + 3 - i});
              break;
            }
          }
        }
      }
    }
    return orfs.filter(orf => orf.length >= 30); // Min 10 amino acids
  };

  const analyzeSequence = (sequence: string) => {
    const gcCount = (sequence.match(/[GC]/g) || []).length;
    const gcContent = (gcCount / sequence.length) * 100;
    const meltingTemp = 64.9 + 41 * (gcCount - 16.4) / sequence.length;
    
    const codons = [];
    for (let i = 0; i < sequence.length - 2; i += 3) {
      codons.push(sequence.slice(i, i + 3));
    }
    
    const restrictionSites = restrictionEnzymes.map(enzyme => {
      const sites = [];
      let index = sequence.indexOf(enzyme.sequence);
      while (index !== -1) {
        sites.push(index);
        index = sequence.indexOf(enzyme.sequence, index + 1);
      }
      return { ...enzyme, sites };
    }).filter(enzyme => enzyme.sites.length > 0);

    const orfs = findORFs(sequence);
    const protein = translateDNA(sequence);
    
    return {
      length: sequence.length,
      gcContent: gcContent.toFixed(1),
      meltingTemp: meltingTemp.toFixed(1),
      codons,
      restrictionSites,
      orfs,
      protein: protein.slice(0, 50) + (protein.length > 50 ? '...' : '')
    };
  };

  const saveToHistory = (sequence: string) => {
    setSequenceHistory(prev => [...prev.slice(0, historyIndex + 1), sequence]);
    setHistoryIndex(prev => prev + 1);
  };

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(prev => prev - 1);
      setCustomSequence(sequenceHistory[historyIndex - 1]);
    }
  };

  const redo = () => {
    if (historyIndex < sequenceHistory.length - 1) {
      setHistoryIndex(prev => prev + 1);
      setCustomSequence(sequenceHistory[historyIndex + 1]);
    }
  };

  const mutateSequence = () => {
    if (mutationPosition >= 0 && mutationPosition < customSequence.length) {
      saveToHistory(customSequence);
      const newSequence = customSequence.split('');
      newSequence[mutationPosition] = mutationBase;
      setCustomSequence(newSequence.join(''));
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't interfere if user is typing in an input/textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'z':
            e.preventDefault();
            if (e.shiftKey) redo(); else undo();
            break;
          case 'y':
            e.preventDefault();
            redo();
            break;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, sequenceHistory]);



  // Auto-update biological outcome when parts change
  useEffect(() => {
    if (geneticParts.length > 0) {
      setBiologicalOutcome(predictBiologicalOutcome(geneticParts));
    } else {
      setBiologicalOutcome(null);
    }
  }, [geneticParts]);

  const predictBiologicalOutcome = (parts: any[]) => {
    const genes = parts.filter(p => p.type === 'gene');
    const promoters = parts.filter(p => p.type === 'promoter');
    const crispr = parts.filter(p => p.type === 'crispr');
    const mutations = parts.filter(p => p.type === 'mutation');
    
    let color = '#ffffff';
    let colorName = 'No Color';
    let function_name = 'Unknown';
    let expression = 'Low';
    let traits = [];
    let prediction = '';
    
    // Determine color based on genes
    if (genes.some(g => g.name === 'GFP')) {
      color = '#22c55e';
      colorName = 'Green Fluorescent';
      function_name = 'Fluorescent Protein';
      traits.push('Green fluorescence under UV light');
      traits.push('Protein folding reporter');
    }
    if (genes.some(g => g.name === 'RFP')) {
      color = '#ef4444';
      colorName = 'Red Fluorescent';
      function_name = 'Fluorescent Protein';
      traits.push('Red fluorescence');
      traits.push('Cell tracking marker');
    }
    if (genes.some(g => g.name === 'LacZ')) {
      color = '#3b82f6';
      colorName = 'Blue (X-gal)';
      function_name = 'Beta-galactosidase';
      traits.push('Blue color with X-gal substrate');
      traits.push('Lactose metabolism');
    }
    
    // Determine expression level
    if (promoters.some(p => p.name === 'T7')) {
      expression = 'Very High';
      traits.push('Strong T7 promoter expression');
    } else if (promoters.some(p => p.name === 'CMV')) {
      expression = 'High';
      traits.push('Mammalian cell expression');
    } else if (promoters.length > 0) {
      expression = 'Medium';
    }
    
    // CRISPR effects
    if (crispr.length > 0) {
      traits.push('Gene editing capability');
      traits.push('Targeted DNA modification');
    }
    
    // Mutation effects
    if (mutations.length > 0) {
      traits.push('Modified protein function');
      traits.push('Altered gene expression');
    }
    
    // Generate prediction
    if (genes.length > 0 && promoters.length > 0) {
      prediction = `This construct should produce ${colorName.toLowerCase()} cells with ${expression.toLowerCase()} expression levels. The ${function_name.toLowerCase()} will be active and visible.`;
    } else if (genes.length > 0) {
      prediction = `Gene present but may have low expression without strong promoter. ${colorName} phenotype expected but weak.`;
    } else {
      prediction = 'No complete gene constructs detected. Limited biological activity expected.';
    }
    
    return {
      color,
      colorName,
      function: function_name,
      expression,
      traits,
      prediction
    };
  };

  const exportSequence = (format: string) => {
    let content = '';
    switch (format) {
      case 'fasta':
        content = `>Custom DNA Sequence\n${customSequence}`;
        break;
      case 'genbank':
        content = `LOCUS       Custom_DNA    ${customSequence.length} bp    DNA     linear   UNK\nDEFINITION  Custom DNA sequence from 4DNA Playground\nORIGIN\n${customSequence.match(/.{1,60}/g)?.map((line, i) => `${String((i * 60) + 1).padStart(9)} ${line.match(/.{1,10}/g)?.join(' ')}`).join('\n')}\n//`;
        break;
      default:
        content = customSequence;
    }
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sequence.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
                  {/* Header */}
                  <div>
                    <h1 className="text-base sm:text-lg font-medium text-gray-900">DNA Playground</h1>
                    <p className="text-xs sm:text-sm text-gray-600">Interactive DNA visualization and mockup tool</p>
                  </div>

                  {/* Instructions */}
                  <Card>
                    <CardHeader className="cursor-pointer" onClick={() => setShowInstructions(!showInstructions)}>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">How to Use</CardTitle>
                          <CardDescription>
                            Explore and interact with your DNA structure
                          </CardDescription>
                        </div>
                        {showInstructions ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </div>
                    </CardHeader>
                    {showInstructions && (
                      <CardContent>
                        <div className="grid md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <h4 className="font-semibold mb-2">Controls:</h4>
                            <ul className="space-y-1 text-gray-600">
                              <li>• Play/Pause: Start or stop the DNA rotation animation</li>
                              <li>• Reset: Return to default view and position</li>
                              <li>• Zoom In/Out: Adjust the magnification level</li>
                              <li>• Speed: Control animation rotation speed</li>
                            </ul>
                          </div>
                          <div>
                            <h4 className="font-semibold mb-2">Interactions:</h4>
                            <ul className="space-y-1 text-gray-600">
                              <li>• Drag: Click and drag to pan around the canvas</li>
                              <li>• Scroll: Use mouse wheel to zoom in/out</li>
                              <li>• Turns: Adjust the number of DNA helix turns</li>
                              <li>• Radius: Change the width of the DNA helix</li>
                            </ul>
                          </div>
                        </div>
                      </CardContent>
                    )}
                  </Card>

                  {/* Quick Actions Bar */}
                  <div className="flex flex-wrap items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <ButtonGroup>
                      <Button size="sm" variant="outline" onClick={undo} disabled={historyIndex <= 0}>
                        ← Undo
                      </Button>
                      <Button size="sm" variant="outline" onClick={redo} disabled={historyIndex >= sequenceHistory.length - 1}>
                        → Redo
                      </Button>
                    </ButtonGroup>
                    <Badge variant="secondary" className="text-xs">
                      Ctrl+Z / Ctrl+Y
                    </Badge>
                    <span className="text-xs text-gray-500">History: {sequenceHistory.length}</span>
                    {customSequence && <span className="text-xs text-gray-500">• {customSequence.length}bp</span>}
                  </div>

                  {/* Main Tools */}
                  <Tabs value={selectedTool} onValueChange={setSelectedTool} className="w-full">
                    <div className="overflow-x-auto scrollbar-hide">
                      <TabsList className="inline-flex w-auto gap-1 bg-transparent">
                        <TabsTrigger value="sequence" className="text-[10px] sm:text-xs px-2 sm:px-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=inactive]:bg-white">Sequence</TabsTrigger>
                        <TabsTrigger value="mutation" className="text-[10px] sm:text-xs px-2 sm:px-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=inactive]:bg-white">Mutation</TabsTrigger>
                        <TabsTrigger value="analysis" className="text-[10px] sm:text-xs px-2 sm:px-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=inactive]:bg-white">Analysis</TabsTrigger>
                        <TabsTrigger value="batch" className="text-[10px] sm:text-xs px-2 sm:px-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=inactive]:bg-white">Batch</TabsTrigger>
                        <TabsTrigger value="outcome" className="text-[10px] sm:text-xs px-2 sm:px-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=inactive]:bg-white">Outcome</TabsTrigger>
                        <TabsTrigger value="export" className="text-[10px] sm:text-xs px-2 sm:px-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=inactive]:bg-white">Export</TabsTrigger>
                      </TabsList>
                    </div>

                    <TabsContent value="sequence" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-sm">
                            DNA Data Import
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-medium mb-2 block">Load from Dashboard:</label>
                              <Select value={selectedDataset} onValueChange={(value) => {
                                setSelectedDataset(value);
                                const dataset = uploadedData.find(d => d.id === value);
                                if (dataset) {
                                  setCustomSequence(dataset.sequence || dataset.rawData || '');
                                  setProjectName(dataset.filename || 'Imported Data');
                                }
                              }}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select uploaded data" />
                                </SelectTrigger>
                                <SelectContent>
                                  {uploadedData.map((data) => (
                                    <SelectItem key={data.id} value={data.id}>
                                      {data.filename} ({data.type})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div>
                              <label className="text-sm font-medium mb-2 block">Or Import DNA File:</label>
                              <Input
                                type="file"
                                accept=".fasta,.fa,.txt,.seq,.gb,.gbk"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onload = (event) => {
                                      const content = event.target?.result as string;
                                      let sequence = '';
                                      if (file.name.endsWith('.fasta') || file.name.endsWith('.fa')) {
                                        sequence = content.split('\n').slice(1).join('').replace(/[^ATGC]/gi, '').toUpperCase();
                                      } else {
                                        sequence = content.replace(/[^ATGC]/gi, '').toUpperCase();
                                      }
                                      setCustomSequence(sequence);
                                    };
                                    reader.readAsText(file);
                                  }
                                }}
                                className="mb-2"
                              />
                              <div className="text-xs text-gray-500">Supported formats: FASTA (.fasta, .fa), Text (.txt), GenBank (.gb, .gbk)</div>
                            </div>
                          </div>
                          
                          <div className="border-t pt-4">
                            <label className="text-sm font-medium mb-2 block">Or paste DNA sequence:</label>
                            <div className="relative">
                              <Textarea
                                value={customSequence}
                                onChange={(e) => {
                                  const input = e.target.value.toUpperCase();
                                  const cleaned = input.replace(/[^ATGC]/g, '');
                                  setCustomSequence(cleaned);
                                }}
                                placeholder="Paste FASTA sequence or raw DNA data..."
                                className={`font-mono ${customSequence && !/^[ATGC]*$/.test(customSequence) ? 'border-red-300' : 'border-green-300'}`}
                                rows={4}
                              />
                              {customSequence && (
                                <div className="absolute top-2 right-2 flex gap-1">
                                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setCustomSequence(customSequence + 'ATCG'.repeat(10))}>
                                    +40bp
                                  </Button>
                                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setCustomSequence(customSequence.split('').reverse().join(''))}>
                                    Reverse
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex gap-2 flex-wrap">
                            <Button onClick={() => setCustomSequence('')} variant="outline" size="sm">
                              Clear
                            </Button>
                            <Button onClick={() => setCustomSequence('ATGAAACGCATTAGCACCACCATTACCACCACCATCACCATTACCACAGGTAACGGTGCGGGCTGA')} variant="outline" size="sm">
                              Sample DNA
                            </Button>
                            <Button onClick={() => setCustomSequence(customSequence + customSequence.split('').reverse().map(b => ({A:'T',T:'A',G:'C',C:'G'}[b])).join(''))} variant="outline" size="sm">
                              + Complement
                            </Button>
                            <Button onClick={() => {
                              const results = localStorage.getItem('analysis_results');
                              if (results) {
                                const parsed = JSON.parse(results);
                                if (parsed.sequence) {
                                  setCustomSequence(parsed.sequence);
                                  setProjectName('From Results');
                                }
                              }
                            }} variant="outline" size="sm">
                              Load Results
                            </Button>
                          </div>
                          
                          {customSequence && (
                            <div className="space-y-3">
                              <div className="p-3 bg-gray-50 rounded text-sm">
                                <div className="font-medium mb-2">Imported Sequence Preview:</div>
                                <div className="font-mono text-xs break-all max-h-32 overflow-y-auto">
                                  {customSequence.match(/.{1,80}/g)?.map((line, i) => (
                                    <div key={i} className="mb-1">
                                      <span className="text-gray-400 mr-2">{String(i * 80 + 1).padStart(6)}:</span>
                                      {line}
                                    </div>
                                  ))}
                                </div>
                                <div className="text-gray-600 mt-2 pt-2 border-t">
                                  Length: {customSequence.length.toLocaleString()} bases
                                </div>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="mutation" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-sm">
                            <Zap className="w-4 h-4" />
                            Mutation Simulator
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <Tabs defaultValue="single" className="w-full">
                            <TabsList className="grid w-full grid-cols-3">
                              <TabsTrigger value="single">Single</TabsTrigger>
                              <TabsTrigger value="batch">Batch</TabsTrigger>
                              <TabsTrigger value="random">Random</TabsTrigger>
                            </TabsList>
                            
                            <TabsContent value="single" className="space-y-4">
                              <div className="grid grid-cols-3 gap-4">
                                <div>
                                  <label className="text-sm font-medium mb-2 block">Position:</label>
                                  <Input
                                    type="number"
                                    value={mutationPosition}
                                    onChange={(e) => setMutationPosition(parseInt(e.target.value) || 0)}
                                    min={0}
                                    max={customSequence.length - 1}
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium mb-2 block">New Base:</label>
                                  <Select value={mutationBase} onValueChange={setMutationBase}>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {bases.map(base => (
                                        <SelectItem key={base} value={base}>{base}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="flex items-end">
                                  <Button onClick={mutateSequence} className="w-full">
                                    Apply Mutation
                                  </Button>
                                </div>
                              </div>
                            </TabsContent>
                            
                            <TabsContent value="batch" className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-sm font-medium mb-2 block">Insert Sequence:</label>
                                  <Input placeholder="ATCG" className="font-mono" />
                                </div>
                                <div>
                                  <label className="text-sm font-medium mb-2 block">At Position:</label>
                                  <Input type="number" placeholder="0" />
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline" onClick={() => {
                                  const deleteCount = 3;
                                  if (mutationPosition < customSequence.length) {
                                    setCustomSequence(customSequence.slice(0, mutationPosition) + customSequence.slice(mutationPosition + deleteCount));
                                  }
                                }}>
                                  Delete 3bp
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => {
                                  const insert = 'ATG';
                                  setCustomSequence(customSequence.slice(0, mutationPosition) + insert + customSequence.slice(mutationPosition));
                                }}>
                                  Insert ATG
                                </Button>
                              </div>
                            </TabsContent>
                            
                            <TabsContent value="random" className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-sm font-medium mb-2 block">Mutation Rate:</label>
                                  <Select defaultValue="1">
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="1">1%</SelectItem>
                                      <SelectItem value="5">5%</SelectItem>
                                      <SelectItem value="10">10%</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="flex items-end">
                                  <Button className="w-full" onClick={() => {
                                    const rate = 0.05;
                                    const newSeq = customSequence.split('').map(base => 
                                      Math.random() < rate ? bases[Math.floor(Math.random() * 4)] : base
                                    ).join('');
                                    setCustomSequence(newSeq);
                                  }}>
                                    Randomize
                                  </Button>
                                </div>
                              </div>
                            </TabsContent>
                          </Tabs>
                          {customSequence && (
                            <div className="p-3 bg-gray-50 rounded">
                              <div className="text-sm font-medium mb-2">Current Sequence:</div>
                              <div className="font-mono text-sm break-all">
                                {customSequence.split('').map((base, i) => (
                                  <span
                                    key={i}
                                    className={i === mutationPosition ? 'bg-yellow-200 px-1 rounded' : ''}
                                  >
                                    {base}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="analysis" className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm">
                              Sequence Analysis
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div className="flex gap-2">
                              <Button 
                                onClick={() => setAnalysisResults(analyzeSequence(customSequence))}
                                disabled={!customSequence}
                                size="sm"
                              >
                                <Calculator className="w-4 h-4 mr-2" />
                                Basic Analysis
                              </Button>
                              <Button 
                                onClick={() => {
                                  const codons = [];
                                  for (let i = 0; i < customSequence.length - 2; i += 3) {
                                    codons.push(customSequence.slice(i, i + 3));
                                  }
                                  const codonFreq = codons.reduce((acc, codon) => {
                                    acc[codon] = (acc[codon] || 0) + 1;
                                    return acc;
                                  }, {} as Record<string, number>);
                                  setAnalysisResults({...analyzeSequence(customSequence), codonFreq, codons});
                                }}
                                disabled={!customSequence}
                                size="sm"
                                variant="outline"
                              >
                                Codon Analysis
                              </Button>
                            </div>
                          
                            {analysisResults && (
                              <div className="space-y-3">
                                <div className="flex justify-between">
                                  <span>Length:</span>
                                  <Badge>{analysisResults.length} bp</Badge>
                                </div>
                                <div className="flex justify-between">
                                  <span>GC Content:</span>
                                  <Badge variant="outline">{analysisResults.gcContent}%</Badge>
                                </div>
                                <div className="flex justify-between">
                                  <span>Melting Temp:</span>
                                  <Badge variant="secondary">{analysisResults.meltingTemp}°C</Badge>
                                </div>
                                {analysisResults.codonFreq && (
                                  <div className="flex justify-between">
                                    <span>Unique Codons:</span>
                                    <Badge variant="outline">{Object.keys(analysisResults.codonFreq).length}</Badge>
                                  </div>
                                )}
                                
                                <div>
                                  <h4 className="font-medium mb-2">Restriction Sites:</h4>
                                  {analysisResults.restrictionSites.length > 0 ? (
                                    <div className="space-y-1">
                                      {analysisResults.restrictionSites.map((enzyme: any) => (
                                        <div key={enzyme.name} className="text-sm">
                                          <span className="font-medium">{enzyme.name}:</span> {enzyme.sites.join(', ')}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-sm text-gray-500">No restriction sites found</div>
                                  )}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm">
                              Sequence Comparison
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div>
                              <label className="text-sm font-medium mb-2 block">Compare with:</label>
                              <Textarea 
                                placeholder="Paste reference sequence..."
                                className="font-mono text-xs"
                                rows={3}
                              />
                            </div>
                            <Button size="sm" className="w-full">
                              Compare Sequences
                            </Button>
                            
                            {/* Pattern Detection */}
                            <div className="space-y-3">
                              <div>
                                <label className="text-sm font-medium mb-2 block">Find Pattern:</label>
                                <div className="flex gap-2">
                                  <Input 
                                    placeholder="ATCG or ATG..."
                                    className="font-mono"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        const pattern = (e.target as HTMLInputElement).value.toUpperCase();
                                        const matches = [];
                                        let index = customSequence.indexOf(pattern);
                                        while (index !== -1) {
                                          matches.push(index);
                                          index = customSequence.indexOf(pattern, index + 1);
                                        }
                                        console.log(`Found ${matches.length} matches at positions:`, matches);
                                      }
                                    }}
                                  />
                                  <Button size="sm" variant="outline">
                                    Find
                                  </Button>
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-2">
                                <Button size="sm" variant="outline" onClick={() => {
                                  const kozak = customSequence.match(/[AG]CCATGG/g);
                                  console.log('Kozak sequences found:', kozak?.length || 0);
                                }}>
                                  Find Kozak
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => {
                                  const polyA = customSequence.match(/A{6,}/g);
                                  console.log('Poly-A tails found:', polyA?.length || 0);
                                }}>
                                  Find Poly-A
                                </Button>
                              </div>
                            </div>
                            
                            {/* Live Diff Preview */}
                            {sequenceHistory.length > 1 && (
                              <div className="p-3 bg-gray-50 rounded">
                                <h4 className="font-medium text-sm mb-2">Recent Changes:</h4>
                                <div className="font-mono text-xs">
                                  {customSequence.split('').map((base, i) => {
                                    const prevSeq = sequenceHistory[historyIndex - 1] || '';
                                    const isChanged = prevSeq[i] !== base;
                                    return (
                                      <span key={i} className={isChanged ? 'bg-yellow-200 px-1 rounded' : ''}>
                                        {base}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </div>
                    </TabsContent>

                    <TabsContent value="batch" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-sm">
                            Batch Operations
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <Button onClick={() => {
                              const variants = [];
                              for (let i = 0; i < 5; i++) {
                                const pos = Math.floor(Math.random() * customSequence.length);
                                const bases = ['A', 'T', 'G', 'C'];
                                const newBase = bases[Math.floor(Math.random() * 4)];
                                const variant = customSequence.split('');
                                variant[pos] = newBase;
                                variants.push(variant.join(''));
                              }
                              alert(`Generated ${variants.length} sequence variants`);
                            }}>
                              Generate Variants
                            </Button>
                            
                            <Button onClick={() => {
                              const codons = ['ATG', 'TAA', 'TAG', 'TGA'];
                              const found = codons.map(codon => {
                                const matches = (customSequence.match(new RegExp(codon, 'g')) || []).length;
                                return `${codon}: ${matches}`;
                              });
                              alert('Codon counts:\n' + found.join('\n'));
                            }}>
                              Batch Codon Count
                            </Button>
                            
                            <Button onClick={() => {
                              const frames = [];
                              for (let frame = 0; frame < 3; frame++) {
                                let protein = '';
                                for (let i = frame; i < customSequence.length - 2; i += 3) {
                                  const codon = customSequence.slice(i, i + 3);
                                  if (codon === 'ATG') protein += 'M';
                                  else if (['TAA', 'TAG', 'TGA'].includes(codon)) protein += '*';
                                  else protein += 'X';
                                }
                                frames.push(`Frame ${frame + 1}: ${protein.slice(0, 20)}...`);
                              }
                              alert('Translation frames:\n' + frames.join('\n'));
                            }}>
                              Translate All Frames
                            </Button>
                            
                            <Button onClick={() => {
                              const enzymes = ['EcoRI', 'BamHI', 'HindIII', 'XbaI', 'SacI'];
                              const sites = ['GAATTC', 'GGATCC', 'AAGCTT', 'TCTAGA', 'GAGCTC'];
                              const results = enzymes.map((enzyme, i) => {
                                const matches = (customSequence.match(new RegExp(sites[i], 'g')) || []).length;
                                return `${enzyme}: ${matches} sites`;
                              });
                              alert('Restriction analysis:\n' + results.join('\n'));
                            }}>
                              Multi-Enzyme Digest
                            </Button>
                          </div>
                          
                          <div className="p-3 bg-blue-50 rounded">
                            <h4 className="font-medium mb-2">Automation Scripts</h4>
                            <div className="grid grid-cols-2 gap-2">
                              <Button size="sm" variant="outline">Optimize for E.coli</Button>
                              <Button size="sm" variant="outline">Remove Repeats</Button>
                              <Button size="sm" variant="outline">Add Kozak Sequence</Button>
                              <Button size="sm" variant="outline">Codon Optimize</Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="outcome" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-sm">
                            Biological Outcome Prediction
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {biologicalOutcome ? (
                            <div className="space-y-4">
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-3">
                                  <div className="flex justify-between items-center">
                                    <span>Expected Color:</span>
                                    <div className="flex items-center gap-2">
                                      <div 
                                        className="w-6 h-6 rounded-full border-2 border-gray-300"
                                        style={{ backgroundColor: biologicalOutcome.color }}
                                      ></div>
                                      <span className="font-medium">{biologicalOutcome.colorName}</span>
                                    </div>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Primary Function:</span>
                                    <Badge variant="outline">{biologicalOutcome.function}</Badge>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Expression Level:</span>
                                    <Badge variant={biologicalOutcome.expression === 'High' ? 'default' : 'secondary'}>
                                      {biologicalOutcome.expression}
                                    </Badge>
                                  </div>
                                </div>
                                
                                <div>
                                  <h4 className="font-medium mb-2">Predicted Traits:</h4>
                                  <div className="space-y-1">
                                    {biologicalOutcome.traits.map((trait: string, i: number) => (
                                      <div key={i} className="text-sm text-gray-600">
                                        • {trait}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                              
                              <div className="p-3 bg-blue-50 rounded">
                                <h4 className="font-medium mb-2">Biological Prediction:</h4>
                                <p className="text-sm text-gray-700">{biologicalOutcome.prediction}</p>
                              </div>
                            </div>
                          ) : (
                            <div className="text-center py-8 text-gray-500">
                              <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                              <p>Add genetic parts to see biological outcome predictions</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="export" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-sm">
                            <Download className="w-4 h-4" />
                            Export & Share
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 gap-2">
                            <Button onClick={() => exportSequence('fasta')} variant="outline" size="sm">
                              <Dna className="w-4 h-4 mr-2" />
                              FASTA
                            </Button>
                            <Button onClick={() => exportSequence('genbank')} variant="outline" size="sm">
                              <BarChart3 className="w-4 h-4 mr-2" />
                              GenBank
                            </Button>
                            <Button 
                              onClick={() => {
                                const analysis = analyzeSequence(customSequence);
                                const csvData = [
                                  ['Property', 'Value'],
                                  ['Length', analysis.length],
                                  ['GC Content', analysis.gcContent + '%'],
                                  ['Melting Temp', analysis.meltingTemp + '°C'],
                                  ['ORFs Found', analysis.orfs?.length || 0],
                                  ['Restriction Sites', analysis.restrictionSites.length],
                                  ['Parts Added', geneticParts.length]
                                ].map(row => row.join(',')).join('\n');
                                
                                const blob = new Blob([csvData], { type: 'text/csv' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = 'dna_analysis.csv';
                                a.click();
                                URL.revokeObjectURL(url);
                              }}
                              variant="outline" 
                              size="sm"
                            >
                              CSV Data
                            </Button>
                            <Button 
                              onClick={() => {
                                const analysis = analyzeSequence(customSequence);
                                const jsonData = {
                                  sequence: customSequence,
                                  analysis,
                                  parts: geneticParts,
                                  timestamp: new Date().toISOString()
                                };
                                
                                const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = 'dna_data.json';
                                a.click();
                                URL.revokeObjectURL(url);
                              }}
                              variant="outline" 
                              size="sm"
                            >
                              JSON Data
                            </Button>
                          </div>
                          
                          <div className="pt-4 border-t space-y-3">
                            <Button 
                              onClick={() => navigator.clipboard.writeText(customSequence)}
                              variant="outline"
                              className="w-full"
                            >
                              <Share2 className="w-4 h-4 mr-2" />
                              Copy Sequence to Clipboard
                            </Button>
                            
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Project Name:</label>
                              <Input 
                                value={projectName}
                                onChange={(e) => setProjectName(e.target.value)}
                                placeholder="Enter project name"
                              />
                            </div>
                            
                            <div className="grid grid-cols-3 gap-2">
                              <Button 
                                onClick={() => {
                                  const projectData = {
                                    name: projectName,
                                    sequence: customSequence,
                                    parts: geneticParts,
                                    outcome: biologicalOutcome
                                  };
                                  // Use encodeURIComponent for better Unicode support
                                  const encoded = encodeURIComponent(JSON.stringify(projectData));
                                  const shareUrl = `${window.location.origin}/playground/shared/${encoded}`;
                                  navigator.clipboard.writeText(shareUrl);
                                  setIsSharing(true);
                                  setTimeout(() => setIsSharing(false), 2000);
                                }}
                                variant="outline"
                                disabled={isSharing}
                                size="sm"
                              >
                                {isSharing ? 'Copied!' : 'Share'}
                              </Button>
                              
                              <Button 
                                onClick={() => window.open('/dashboard/results', '_blank')}
                                variant="outline" 
                                size="sm"
                              >
                                Results
                              </Button>
                              
                              <Button 
                                onClick={() => window.open('/dashboard/analytics', '_blank')}
                                variant="outline" 
                                size="sm"
                              >
                                Analytics
                              </Button>
                            </div>
                            
                            <div className="pt-4 border-t space-y-3">
                              <h4 className="font-medium">Collaboration</h4>
                              <div className="flex gap-2">
                                <Input 
                                  placeholder="Enter share code..."
                                  value={shareCode}
                                  onChange={(e) => setShareCode(e.target.value)}
                                  className="text-xs"
                                />
                                <Button size="sm" onClick={() => {
                                  if (shareCode) {
                                    setLiveMode(true);
                                    alert('Connected to live session!');
                                  }
                                }}>
                                  Join
                                </Button>
                              </div>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="w-full"
                                onClick={() => {
                                  const code = Math.random().toString(36).substring(7);
                                  navigator.clipboard.writeText(code);
                                  setLiveMode(true);
                                  alert('Share code copied: ' + code);
                                }}
                              >
                                Start Live Session
                              </Button>
                              {liveMode && (
                                <Badge variant="default" className="w-full justify-center">
                                  Live Session Active
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>

                  {/* DNA Canvas and Parts Layout */}
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 sm:gap-4">
                    {/* Genetic Parts Library - Sidebar */}
                    <Card className="lg:col-span-1">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                          Parts Library
                        </CardTitle>
                        <Input 
                          placeholder="Search parts..."
                          className="mt-2 h-8 text-xs"
                          value={partSearch}
                          onChange={(e) => setPartSearch(e.target.value)}
                        />
                      </CardHeader>
                      <CardContent className="space-y-3 max-h-96 overflow-y-auto">
                        {/* Genetic Parts Grid */}
                        <div className="grid grid-cols-2 gap-2">
                          {/* Genes */}
                          <div 
                            draggable
                            className="p-2 bg-gray-50 border border-gray-200 rounded cursor-move hover:bg-gray-100 text-xs transition-all hover:shadow-sm"
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({type: 'gene', name: 'GFP', sequence: 'ATGGTGAGCAAGGGCGAG', color: '#6b7280'}))}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <Atom className="w-3 h-3 text-gray-600" />
                              <span className="font-medium">GFP</span>
                            </div>
                            <div className="text-xs text-gray-500">18bp</div>
                          </div>
                          
                          <div 
                            draggable
                            className="p-2 bg-gray-50 border border-gray-200 rounded cursor-move hover:bg-gray-100 text-xs transition-all hover:shadow-sm"
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({type: 'gene', name: 'RFP', sequence: 'ATGGCCTCCTCCGAGAAC', color: '#6b7280'}))}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <Atom className="w-3 h-3 text-gray-600" />
                              <span className="font-medium">RFP</span>
                            </div>
                            <div className="text-xs text-gray-500">18bp</div>
                          </div>
                          
                          <div 
                            draggable
                            className="p-2 bg-gray-50 border border-gray-200 rounded cursor-move hover:bg-gray-100 text-xs transition-all hover:shadow-sm"
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({type: 'gene', name: 'LacZ', sequence: 'ATGACCATGATTACGGAT', color: '#6b7280'}))}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <Atom className="w-3 h-3 text-gray-600" />
                              <span className="font-medium">LacZ</span>
                            </div>
                            <div className="text-xs text-gray-500">18bp</div>
                          </div>
                          
                          {/* Promoters */}
                          <div 
                            draggable
                            className="p-2 bg-gray-50 border border-gray-200 rounded cursor-move hover:bg-gray-100 text-xs transition-all hover:shadow-sm"
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({type: 'promoter', name: 'T7', sequence: 'TAATACGACTCACTATAG', color: '#6b7280'}))}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <Play className="w-3 h-3 text-gray-600" />
                              <span className="font-medium">T7</span>
                            </div>
                            <div className="text-xs text-gray-500">Promoter</div>
                          </div>
                          
                          <div 
                            draggable
                            className="p-2 bg-gray-50 border border-gray-200 rounded cursor-move hover:bg-gray-100 text-xs transition-all hover:shadow-sm"
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({type: 'promoter', name: 'CMV', sequence: 'GTTGACATTGATTATTGAC', color: '#6b7280'}))}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <Play className="w-3 h-3 text-gray-600" />
                              <span className="font-medium">CMV</span>
                            </div>
                            <div className="text-xs text-gray-500">Promoter</div>
                          </div>
                          
                          {/* CRISPR */}
                          <div 
                            draggable
                            className="p-2 bg-gray-50 border border-gray-200 rounded cursor-move hover:bg-gray-100 text-xs transition-all hover:shadow-sm"
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({type: 'crispr', name: 'Cas9', sequence: 'NGG', color: '#6b7280'}))}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <Scissors className="w-3 h-3 text-gray-600" />
                              <span className="font-medium">Cas9</span>
                            </div>
                            <div className="text-xs text-gray-500">CRISPR</div>
                          </div>
                          
                          {/* Terminator */}
                          <div 
                            draggable
                            className="p-2 bg-gray-50 border border-gray-200 rounded cursor-move hover:bg-gray-100 text-xs transition-all hover:shadow-sm"
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({type: 'terminator', name: 'T7 Term', sequence: 'GCTAGTTATTGCTCAGCGG', color: '#6b7280'}))}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <Square className="w-3 h-3 text-gray-600" />
                              <span className="font-medium">T7 Term</span>
                            </div>
                            <div className="text-xs text-gray-500">Terminator</div>
                          </div>
                          
                          {/* Resistance */}
                          <div 
                            draggable
                            className="p-2 bg-gray-50 border border-gray-200 rounded cursor-move hover:bg-gray-100 text-xs transition-all hover:shadow-sm"
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({type: 'resistance', name: 'AmpR', sequence: 'ATGAGTATTCAACATTTCCG', color: '#6b7280'}))}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <Shield className="w-3 h-3 text-gray-600" />
                              <span className="font-medium">AmpR</span>
                            </div>
                            <div className="text-xs text-gray-500">Resistance</div>
                          </div>
                        </div>

                        {/* AI Suggestions */}
                        <div className="pt-3 border-t">
                          <h4 className="font-medium text-xs mb-2 text-gray-600">AI SUGGESTIONS</h4>
                          <div className="space-y-1">
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="w-full h-8 text-xs"
                              onClick={() => {
                                const suggestions = [
                                  'Add ribosome binding site before gene',
                                  'Consider adding terminator sequence',
                                  'GC content could be optimized',
                                  'Kozak sequence recommended for expression'
                                ];
                                const random = suggestions[Math.floor(Math.random() * suggestions.length)];
                                alert('AI Suggestion: ' + random);
                              }}
                            >
                              Get AI Suggestions
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="w-full h-8 text-xs"
                              onClick={() => {
                                const optimized = customSequence.replace(/AAAA/g, 'AAGA').replace(/TTTT/g, 'TTTA');
                                setCustomSequence(optimized);
                                alert('Sequence optimized for expression!');
                              }}
                            >
                              Auto-Optimize
                            </Button>
                          </div>
                        </div>

                        {/* Quick Templates */}
                        <div className="pt-3 border-t">
                          <h4 className="font-medium text-xs mb-2 text-gray-600">TEMPLATES</h4>
                          <div className="space-y-1">
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="w-full h-8 text-xs"
                              onClick={() => {
                                const template = [
                                  {id: 'tmpl_1', type: 'promoter', name: 'T7', sequence: 'TAATACGACTCACTATAG', color: '#16a34a', position: 0},
                                  {id: 'tmpl_2', type: 'gene', name: 'GFP', sequence: 'ATGGTGAGCAAGGGCGAG', color: '#22c55e', position: 18}
                                ];
                                setGeneticParts(template);
                                setCustomSequence('TAATACGACTCACTATAGATGGTGAGCAAGGGCGAG');
                              }}
                            >
                              GFP Expression
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="w-full h-8 text-xs"
                              onClick={() => {
                                const plasmid = [
                                  {id: 'plas_1', type: 'promoter', name: 'CMV', sequence: 'GTTGACATTGATTATTGAC', color: '#059669', position: 0},
                                  {id: 'plas_2', type: 'gene', name: 'RFP', sequence: 'ATGGCCTCCTCCGAGAAC', color: '#ef4444', position: 19},
                                  {id: 'plas_3', type: 'terminator', name: 'T7 Term', sequence: 'GCTAGTTATTGCTCAGCGG', color: '#ea580c', position: 37},
                                  {id: 'plas_4', type: 'resistance', name: 'AmpR', sequence: 'ATGAGTATTCAACATTTCCG', color: '#eab308', position: 56}
                                ];
                                setGeneticParts(plasmid);
                                setCustomSequence('GTTGACATTGATTATTGACATGGCCTCCTCCGAGAACGCTAGTTATTGCTCAGCGGATGAGTATTCAACATTTCCG');
                              }}
                            >
                              Full Plasmid
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="w-full h-8 text-xs"
                              onClick={() => {
                                setGeneticParts([]);
                                setCustomSequence('');
                              }}
                            >
                              Clear All
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* DNA Canvas */}
                    <div className="lg:col-span-3">
                      <Card className="p-2 sm:p-4">
                        {/* Visualization Controls */}
                        <div className="relative">
                          <div 
                            className="relative border-2 border-dashed border-gray-300 rounded-lg p-2 sm:p-4 bg-gray-50/30 min-h-[400px] sm:min-h-[600px] overflow-x-auto"
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.currentTarget.style.borderColor = '#3b82f6';
                              e.currentTarget.style.backgroundColor = '#dbeafe';
                            }}
                            onDragLeave={(e) => {
                              e.preventDefault();
                              e.currentTarget.style.borderColor = '#d1d5db';
                              e.currentTarget.style.backgroundColor = 'rgba(249, 250, 251, 0.3)';
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.currentTarget.style.borderColor = '#d1d5db';
                              e.currentTarget.style.backgroundColor = 'rgba(249, 250, 251, 0.3)';
                              
                              const data = e.dataTransfer.getData('text/plain');
                              
                              if (data) {
                                try {
                                  const part = JSON.parse(data);
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const x = e.clientX - rect.left;
                                  const position = customSequence ? Math.floor((x / rect.width) * customSequence.length) : 0;
                                  
                                  const newPart = {
                                    id: `part_${Date.now()}`,
                                    type: part.type,
                                    name: part.name,
                                    sequence: part.sequence,
                                    color: part.color,
                                    position: Math.max(0, position)
                                  };
                                  
                                  setGeneticParts(prev => [...prev, newPart]);
                                  
                                  if (customSequence && part.sequence && !['X', 'DEL', 'INS'].includes(part.sequence)) {
                                    const newSequence = customSequence.slice(0, position) + part.sequence + customSequence.slice(position);
                                    setCustomSequence(newSequence);
                                  }
                                } catch (error) {
                                  console.error('Drop error:', error);
                                }
                              }
                            }}
                          >
                            <DNACanvas width={800} height={600} />
                            
                            {/* Bulk Actions for Parts */}
                            {geneticParts.length > 0 && (
                              <div className="absolute top-2 left-2 z-20">
                                <ButtonGroup>
                                  <Button size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => {
                                    // Select all parts logic
                                    alert(`Selected all ${geneticParts.length} parts`);
                                  }}>
                                    <CheckSquare className="w-3 h-3 mr-1" />
                                    All ({geneticParts.length})
                                  </Button>
                                  <Button size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => {
                                    setGeneticParts([]);
                                  }}>
                                    <Trash2 className="w-3 h-3 mr-1" />
                                    Clear
                                  </Button>
                                  <Button size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => {
                                    // Align parts evenly
                                    const spacing = customSequence.length / (geneticParts.length + 1);
                                    const aligned = geneticParts.map((part, i) => ({
                                      ...part,
                                      position: Math.floor(spacing * (i + 1))
                                    }));
                                    setGeneticParts(aligned);
                                  }}>
                                    <FolderOpen className="w-3 h-3 mr-1" />
                                    Align
                                  </Button>
                                </ButtonGroup>
                              </div>
                            )}
                            
                            {/* Parts Overlay */}
                            {geneticParts.map((part) => {
                              const x = customSequence ? (part.position / customSequence.length) * (800 - 32) + 16 : 16;
                              return (
                                <div
                                  key={part.id}
                                  className="absolute z-10 group"
                                  style={{
                                    left: `${x}px`,
                                    top: '30px',
                                    transform: 'translateX(-50%)'
                                  }}
                                >
                                  <div 
                                    className="px-2 py-1 rounded text-xs font-bold text-white cursor-pointer hover:scale-110 transition-all shadow-lg relative"
                                    style={{ backgroundColor: part.color }}
                                    onClick={() => setGeneticParts(prev => prev.filter(p => p.id !== part.id))}
                                  >
                                    {part.name}
                                    {/* Tooltip */}
                                    <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                      {part.name} • Pos: {part.position} • {part.sequence.length}bp
                                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-black"></div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                            
                            {/* Drop Instructions & Live Preview */}
                            {geneticParts.length === 0 ? (
                              <div className="absolute bottom-6 left-6 pointer-events-none">
                                <div className="text-gray-400 text-xs sm:text-sm">
                                  <div className="text-xl mb-2">DNA</div>
                                  <div className="hidden sm:block">Drag genetic parts from the left panel</div>
                                  <div className="sm:hidden">Drag parts here</div>
                                  <div className="hidden sm:block">and drop them here</div>
                                </div>
                              </div>
                            ) : (
                              <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded px-2 py-1 text-xs border">
                                {geneticParts.length} part{geneticParts.length !== 1 ? 's' : ''} • {customSequence.length}bp total
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    </div>
                  </div>

                  {/* Quick Stats with Live Updates */}
                  {customSequence && (
                    <div className="space-y-3 sm:space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 sm:gap-3">
                        <div className="bg-white border border-gray-200 rounded-lg p-2 sm:p-3 text-center">
                          <div className="text-base sm:text-xl font-semibold text-gray-900">{customSequence.length}</div>
                          <div className="text-[10px] sm:text-xs text-gray-500 mt-1">Base Pairs</div>
                        </div>
                        <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                          <div className="text-xl font-semibold text-gray-900">
                            {((customSequence.match(/[GC]/g) || []).length / customSequence.length * 100).toFixed(0)}%
                          </div>
                          <div className="text-xs text-gray-500 mt-1">GC Content</div>
                        </div>
                        <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                          <div className="text-xl font-semibold text-gray-900">{Math.ceil(customSequence.length / 3)}</div>
                          <div className="text-xs text-gray-500 mt-1">Codons</div>
                        </div>
                        <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                          <div className="text-xl font-semibold text-gray-900">
                            {restrictionEnzymes.reduce((acc, enzyme) => {
                              const matches = customSequence.match(new RegExp(enzyme.sequence, 'g'));
                              return acc + (matches ? matches.length : 0);
                            }, 0)}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">Cut Sites</div>
                        </div>
                        <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                          <div className="text-xl font-semibold text-gray-900">{geneticParts.length}</div>
                          <div className="text-xs text-gray-500 mt-1">Parts Added</div>
                        </div>
                      </div>
                      
                      {/* Quality Score */}
                      <Card className="p-3 sm:p-4">
                        <div className="flex items-center justify-between mb-4">
                          <span className="font-medium">Sequence Quality Score</span>
                          <Badge variant="outline">
                            {(() => {
                              const gc = (customSequence.match(/[GC]/g) || []).length / customSequence.length * 100;
                              const hasORF = customSequence.includes('ATG');
                              const goodLength = customSequence.length > 50;
                              const goodGC = gc >= 40 && gc <= 60;
                              const score = [goodLength, goodGC, hasORF].filter(Boolean).length;
                              return ['Poor', 'Fair', 'Good', 'Excellent'][score] || 'Poor';
                            })()}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <span>Length {customSequence.length > 50 ? '✓' : '✗'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span>GC Content {(() => {
                              const gc = (customSequence.match(/[GC]/g) || []).length / customSequence.length * 100;
                              return gc >= 40 && gc <= 60 ? '✓' : '✗';
                            })()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span>Start Codon {customSequence.includes('ATG') ? '✓' : '✗'}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm mt-4 pt-4 border-t">
                          <div className="text-center">
                            <div className="text-lg font-bold">{Math.round(customSequence.length / 1000 * 100) / 100}k</div>
                            <div className="text-gray-600">Size (kb)</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold">{geneticParts.length}</div>
                            <div className="text-gray-600">Complexity</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold">{sequenceHistory.length}</div>
                            <div className="text-gray-600">Edits Made</div>
                          </div>
                        </div>
                      </Card>
                    </div>
                  )}

                  {/* Educational Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>DNA Structure</CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm text-gray-600">
                        <p>
                          The DNA double helix consists of two antiparallel strands wound around each other. 
                          Each strand is made up of nucleotides containing one of four bases: Adenine (A), 
                          Thymine (T), Guanine (G), and Cytosine (C).
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Playground Features</CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm text-gray-600">
                        <ul className="space-y-1">
                          <li>• Input custom DNA sequences</li>
                          <li>• Simulate point mutations</li>
                          <li>• Analyze GC content and melting temperature</li>
                          <li>• Find restriction enzyme cut sites</li>
                          <li>• Export sequences in multiple formats</li>
                        </ul>
                      </CardContent>
                    </Card>
                  </div>
    </div>
  );
}
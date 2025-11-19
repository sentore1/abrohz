"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { TemplatesSkeleton } from "@/components/templates-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

import { Plus, Play, Trash2 } from "lucide-react";

export default function TemplatesPage() {
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<any[]>([]);
  const [newTemplateName, setNewTemplateName] = useState('');
  const router = useRouter();

  const defaultTemplates = [
    {
      id: 'gfp_basic',
      name: 'Basic GFP Expression',
      description: 'Simple GFP expression construct',
      parts: [
        {type: 'promoter', name: 'T7', sequence: 'TAATACGACTCACTATAG', color: '#16a34a'},
        {type: 'gene', name: 'GFP', sequence: 'ATGGTGAGCAAGGGCGAG', color: '#22c55e'}
      ],
      sequence: 'TAATACGACTCACTATAGATGGTGAGCAAGGGCGAG',
      category: 'Expression'
    },
    {
      id: 'dual_reporter',
      name: 'Dual Reporter System',
      description: 'GFP and RFP dual expression',
      parts: [
        {type: 'promoter', name: 'CMV', sequence: 'GTTGACATTGATTATTGAC', color: '#059669'},
        {type: 'gene', name: 'GFP', sequence: 'ATGGTGAGCAAGGGCGAG', color: '#22c55e'},
        {type: 'gene', name: 'RFP', sequence: 'ATGGCCTCCTCCGAGAAC', color: '#ef4444'}
      ],
      sequence: 'GTTGACATTGATTATTGACATGGTGAGCAAGGGCGAGATGGCCTCCTCCGAGAAC',
      category: 'Reporter'
    },
    {
      id: 'crispr_system',
      name: 'CRISPR Editing System',
      description: 'Basic CRISPR-Cas9 construct',
      parts: [
        {type: 'promoter', name: 'T7', sequence: 'TAATACGACTCACTATAG', color: '#16a34a'},
        {type: 'crispr', name: 'Cas9', sequence: 'NGG', color: '#a855f7'}
      ],
      sequence: 'TAATACGACTCACTATAGATCGATCGNGG',
      category: 'Editing'
    },
    {
      id: 'luciferase_reporter',
      name: 'Luciferase Reporter',
      description: 'Bioluminescent reporter system',
      parts: [
        {type: 'promoter', name: 'CMV', sequence: 'GTTGACATTGATTATTGAC', color: '#059669'},
        {type: 'gene', name: 'Luciferase', sequence: 'ATGGAAGACGCCAAAAAC', color: '#f59e0b'}
      ],
      sequence: 'GTTGACATTGATTATTGACATGGAAGACGCCAAAAAC',
      category: 'Reporter'
    },
    {
      id: 'protein_purification',
      name: 'His-Tag Purification',
      description: 'Protein with His-tag for purification',
      parts: [
        {type: 'promoter', name: 'T7', sequence: 'TAATACGACTCACTATAG', color: '#16a34a'},
        {type: 'tag', name: 'His-Tag', sequence: 'CATCATCATCATCATCAT', color: '#8b5cf6'},
        {type: 'gene', name: 'Target', sequence: 'ATGAAAGCGCTGAAAGCG', color: '#06b6d4'}
      ],
      sequence: 'TAATACGACTCACTATAGATGCATCATCATCATCATCATATGAAAGCGCTGAAAGCG',
      category: 'Expression'
    },
    {
      id: 'inducible_system',
      name: 'Lac Inducible System',
      description: 'IPTG-inducible expression system',
      parts: [
        {type: 'promoter', name: 'Lac', sequence: 'AATTGTGAGCGCTCACAA', color: '#16a34a'},
        {type: 'operator', name: 'LacO', sequence: 'TGTGTGGAATTGTGAGCG', color: '#dc2626'},
        {type: 'gene', name: 'Target', sequence: 'ATGAAAGCGCTGAAAGCG', color: '#06b6d4'}
      ],
      sequence: 'AATTGTGAGCGCTCACAATGTGTGGAATTGTGAGCGATGAAAGCGCTGAAAGCG',
      category: 'Expression'
    },
    {
      id: 'base_editor',
      name: 'Base Editor System',
      description: 'Cytosine base editor construct',
      parts: [
        {type: 'promoter', name: 'U6', sequence: 'GAGGGCCTATTTCCCATG', color: '#16a34a'},
        {type: 'editor', name: 'BE4max', sequence: 'ATGAAACGGACAGCCGAC', color: '#a855f7'}
      ],
      sequence: 'GAGGGCCTATTTCCCATGATGAAACGGACAGCCGAC',
      category: 'Editing'
    },
    {
      id: 'prime_editor',
      name: 'Prime Editor v3',
      description: 'Precise genome editing system',
      parts: [
        {type: 'promoter', name: 'CMV', sequence: 'GTTGACATTGATTATTGAC', color: '#059669'},
        {type: 'editor', name: 'PE3', sequence: 'ATGAAACGGACAGCCGAC', color: '#a855f7'},
        {type: 'rt', name: 'RT', sequence: 'GCGAAAGCGCTGAAAGCG', color: '#ec4899'}
      ],
      sequence: 'GTTGACATTGATTATTGACATGAAACGGACAGCCGACGCGAAAGCGCTGAAAGCG',
      category: 'Editing'
    },
    {
      id: 'biosensor',
      name: 'Calcium Biosensor',
      description: 'Genetically encoded calcium indicator',
      parts: [
        {type: 'promoter', name: 'CMV', sequence: 'GTTGACATTGATTATTGAC', color: '#059669'},
        {type: 'sensor', name: 'GCaMP', sequence: 'ATGGTGAGCAAGGGCGAG', color: '#10b981'}
      ],
      sequence: 'GTTGACATTGATTATTGACATGGTGAGCAAGGGCGAG',
      category: 'Biosensor'
    },
    {
      id: 'optogenetic',
      name: 'Optogenetic Control',
      description: 'Light-activated protein system',
      parts: [
        {type: 'promoter', name: 'CMV', sequence: 'GTTGACATTGATTATTGAC', color: '#059669'},
        {type: 'opsin', name: 'ChR2', sequence: 'ATGGATTATGGCGGCCTG', color: '#3b82f6'}
      ],
      sequence: 'GTTGACATTGATTATTGACATGGATTATGGCGGCCTG',
      category: 'Optogenetics'
    },
    {
      id: 'metabolic_pathway',
      name: 'Metabolic Pathway',
      description: 'Multi-enzyme biosynthesis pathway',
      parts: [
        {type: 'promoter', name: 'T7', sequence: 'TAATACGACTCACTATAG', color: '#16a34a'},
        {type: 'enzyme', name: 'Enzyme1', sequence: 'ATGAAAGCGCTGAAAGCG', color: '#f59e0b'},
        {type: 'enzyme', name: 'Enzyme2', sequence: 'ATGCCCGCGCTGAAAGCG', color: '#f97316'}
      ],
      sequence: 'TAATACGACTCACTATAGATGAAAGCGCTGAAAGCGATGCCCGCGCTGAAAGCG',
      category: 'Metabolism'
    },
    {
      id: 'split_system',
      name: 'Split-GFP System',
      description: 'Protein complementation assay',
      parts: [
        {type: 'promoter', name: 'CMV', sequence: 'GTTGACATTGATTATTGAC', color: '#059669'},
        {type: 'fragment', name: 'GFP1-10', sequence: 'ATGGTGAGCAAGGGCGAG', color: '#22c55e'},
        {type: 'fragment', name: 'GFP11', sequence: 'CTGAACTTGTGGCCGTTT', color: '#16a34a'}
      ],
      sequence: 'GTTGACATTGATTATTGACATGGTGAGCAAGGGCGAGCTGAACTTGTGGCCGTTT',
      category: 'Reporter'
    }
  ];

  useEffect(() => {
    setTimeout(() => {
      const saved = localStorage.getItem('dna_templates') || '[]';
      const userTemplates = JSON.parse(saved);
      setTemplates([...defaultTemplates, ...userTemplates]);
      setLoading(false);
    }, 500);
  }, []);

  if (loading) {
    return <TemplatesSkeleton />
  }

  const saveCurrentAsTemplate = () => {
    if (!newTemplateName) return;
    
    const currentData = localStorage.getItem('analysis_results');
    if (!currentData) return;
    
    const data = JSON.parse(currentData);
    const newTemplate = {
      id: Date.now().toString(),
      name: newTemplateName,
      description: 'Custom template from playground',
      parts: data.parts || [],
      sequence: data.sequence || '',
      category: 'Custom',
      timestamp: new Date().toISOString()
    };
    
    const userTemplates = JSON.parse(localStorage.getItem('dna_templates') || '[]');
    userTemplates.push(newTemplate);
    localStorage.setItem('dna_templates', JSON.stringify(userTemplates));
    
    setTemplates([...defaultTemplates, ...userTemplates]);
    setNewTemplateName('');
  };

  const loadTemplate = (template: any) => {
    localStorage.setItem('playground_load', JSON.stringify(template));
    router.push('/dashboard/dna-playground');
  };

  const deleteTemplate = (id: string) => {
    const userTemplates = JSON.parse(localStorage.getItem('dna_templates') || '[]');
    const filtered = userTemplates.filter((t: any) => t.id !== id);
    localStorage.setItem('dna_templates', JSON.stringify(filtered));
    setTemplates([...defaultTemplates, ...filtered]);
  };

  const categories: string[] = Array.from(new Set(templates.map(t => t.category)));

  return (
    <div className="flex flex-1 flex-col gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
            <h1 className="text-base sm:text-lg font-medium">Template Library</h1>
            <div className="flex gap-2 w-full sm:w-auto">
              <Input
                placeholder="Template name..."
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                className="flex-1 sm:w-48 text-xs sm:text-sm"
              />
              <Button onClick={saveCurrentAsTemplate} disabled={!newTemplateName} size="sm" className="text-xs sm:text-sm">
                <Plus className="w-4 h-4 mr-1" />
                Save Current
              </Button>
            </div>
          </div>

          {categories.map(category => {
            const categoryColors: Record<string, string> = {
              'Expression': '#10B981',
              'Reporter': '#F59E0B', 
              'Editing': '#A855F7',
              'Biosensor': '#06B6D4',
              'Optogenetics': '#3B82F6',
              'Metabolism': '#F97316',
              'Custom': '#6B7280'
            };
            const categoryColor = categoryColors[category] || '#6B7280';
            
            return (
              <div key={category} className="mb-4 sm:mb-6">
                <div className="flex items-center gap-2 mb-2 sm:mb-3 px-2 py-1 bg-gray-50 rounded">
                  <div
                    className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full"
                    style={{ backgroundColor: categoryColor }}
                  />
                  <h2 className="text-xs sm:text-sm font-semibold">{category} Templates</h2>
                </div>
                <div className="space-y-1">
                  {templates.filter(t => t.category === category).map((template) => (
                    <div
                      key={template.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 p-2 hover:bg-gray-50 rounded border"
                    >
                      <div
                        className="h-2 w-2 shrink-0 rounded-full hidden sm:block"
                        style={{ backgroundColor: categoryColor }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="m-0 font-medium text-xs sm:text-sm truncate">{template.name}</p>
                        <p className="m-0 text-[10px] sm:text-xs text-gray-500 truncate">{template.description}</p>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                      <Badge variant="outline" className="text-[10px] sm:text-xs">{template.sequence.length}bp</Badge>
                      <Button size="sm" onClick={() => loadTemplate(template)} className="text-xs h-6 px-2 flex-1 sm:flex-none">
                        <Play className="w-3 h-3" />
                      </Button>
                      {template.category === 'Custom' && (
                        <Button size="sm" variant="outline" onClick={() => deleteTemplate(template.id)} className="h-6 px-2 flex-1 sm:flex-none">
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
    </div>
  );
}
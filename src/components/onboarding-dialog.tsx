"use client";

import { ArrowRightIcon, Dna, Upload, BarChart, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export function OnboardingDialog() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const checkFirstTime = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const hasSeenOnboarding = localStorage.getItem(`onboarding-${user.id}`);
        if (!hasSeenOnboarding) {
          setIsOpen(true);
        }
      }
    };
    
    checkFirstTime();
  }, []);

  const steps = [
    {
      title: "Welcome to 4-DNA",
      description: "Unlock the secrets of your genetic code with personalized DNA analysis and insights.",
      media: (
        <div className="flex h-64 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-blue-800 relative overflow-hidden">
          <div className="absolute inset-0 bg-blue-500/20 animate-pulse" />
          <Dna className="h-24 w-24 text-white animate-spin" style={{ animationDuration: '8s' }} />
        </div>
      ),
    },
    {
      title: "Upload Your DNA Data",
      description: "Securely upload your raw DNA file from 23andMe, AncestryDNA, or other providers to get started.",
      media: (
        <div className="flex h-64 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 relative">
          <div className="absolute inset-0 bg-white/10 rounded-full w-32 h-32 animate-ping" />
          <Upload className="h-24 w-24 text-white" />
        </div>
      ),
    },
    {
      title: "Get Personalized Insights",
      description: "Receive detailed analysis on health, fitness, nutrition, and ancestry based on your unique genetic profile.",
      media: (
        <div className="flex h-64 items-center justify-center rounded-lg bg-gradient-to-br from-blue-400 to-blue-600 relative">
          <div className="absolute top-4 left-4 w-2 h-2 bg-white/60 rounded-full animate-bounce" />
          <div className="absolute top-8 right-6 w-1 h-1 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0.5s' }} />
          <BarChart className="h-24 w-24 text-white" />
        </div>
      ),
    },
    {
      title: "Your Data is Secure",
      description: "We use enterprise-grade encryption and never share your genetic information with third parties.",
      media: (
        <div className="flex h-64 items-center justify-center rounded-lg bg-gradient-to-br from-blue-700 to-blue-900 relative">
          <div className="absolute inset-4 border-2 border-white/20 rounded-lg animate-pulse" />
          <Shield className="h-24 w-24 text-white" />
        </div>
      ),
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleComplete = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      localStorage.setItem(`onboarding-${user.id}`, 'true');
    }
    
    setIsOpen(false);
  };

  const handleSkip = () => {
    handleComplete();
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-2xl">
        <div className="space-y-6">
          {steps[currentStep].media}
          <div className="space-y-2 text-center">
            <h2 className="font-bold text-2xl">{steps[currentStep].title}</h2>
            <p className="text-muted-foreground">
              {steps[currentStep].description}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {steps.map((_, index) => (
                <div
                  className={cn(
                    "h-2 w-8 rounded-full transition-all duration-300",
                    index === currentStep ? "bg-blue-600" : "bg-blue-200"
                  )}
                  key={index}
                />
              ))}
            </div>
            <div className="flex gap-4">
              {currentStep < steps.length - 1 && (
                <Button onClick={handleSkip} variant="ghost">
                  Skip
                </Button>
              )}
              <Button onClick={handleNext} className="bg-blue-600 hover:bg-blue-700">
                {currentStep === steps.length - 1 ? "Get Started" : "Next"}
                <ArrowRightIcon className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
import React, { useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Phone, Mail, Upload, MessageCircle, CheckCircle, Mic, Save, Bell, ArrowDown, Loader2 } from 'lucide-react';
import { getUserDisplayName, getClaimId, getConversation, storeClaimDetails } from '@/utils/storage';
import { calculateClaimProgress } from '@/utils/claim-progress';
import { useConversation } from '@/hooks/useConversation';
import { useToast } from '@/hooks/use-toast';
import { claimsApi } from '@/services/claimsApi';

const PhenixEngagement = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { createConversation, isLoading } = useConversation();
  const [isStarting, setIsStarting] = useState(false);
  
  const claimId = searchParams.get('claimId') || getClaimId()
  const itemCount = parseInt(searchParams.get('items') || '1');
  const insurerName = searchParams.get('insurer');
  const storedUserName = getUserDisplayName();
  // Support both 'fname' and 'name' query parameters for backwards compatibility
  const fnameFromUrl = searchParams.get('fname') || searchParams.get('name');
  const customerName = fnameFromUrl || storedUserName || 'Margaret';
  
  // Extract just the first name for URL parameters (in case customerName is full name like "Awais Ullah")
  const firstName = customerName.split(' ')[0].trim();

  // Calculate progress from localStorage claim details
  const progress = useMemo(() => calculateClaimProgress(), []);

  const handleStartClaim = async () => {
    // Set loading state IMMEDIATELY when button is clicked
    setIsStarting(true);
    const existingConversation = getConversation();
    
    if (existingConversation && existingConversation.claimId === claimId && existingConversation.status === 'active') {
      navigate(`/chat-new?claimId=${claimId}&items=${itemCount}&insurer=${insurerName}&fname=${firstName}`);
      return;
    }

    try {
      // Fetch claim details from API
      if (claimId) {
        try {
          const claimDetails = await claimsApi.getClaimDetails(claimId);
          // Ssave claim details to local storage
          storeClaimDetails(claimDetails);
        } catch (error) {
          console.error('Failed to fetch claim details:', error);
          // Continue with conversation creation even if claim details fetch fails
          toast({
            title: 'Warning',
            description: 'Could not fetch claim details, but continuing with conversation.',
            variant: 'default',
          });
        }
      }

      const deviceId = localStorage.getItem('phx_device_id') || crypto.randomUUID();
      if (!localStorage.getItem('phx_device_id')) {
        localStorage.setItem('phx_device_id', deviceId);
      }

      await createConversation({
        claimId: claimId,
        userName: customerName,
        deviceId: deviceId,
        summary: `Conversation started for claim ${claimId}`,
      });

      navigate(`/chat-new?claimId=${claimId}&items=${itemCount}&insurer=${insurerName}&fname=${firstName}`);
    } catch (error) {
      console.error('Failed to create conversation:', error);
      setIsStarting(false); // Reset loading state on error
      toast({
        title: 'Failed to start conversation',
        description: error instanceof Error ? error.message : 'Please try again',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[hsl(var(--phenix-cream))] via-white to-[hsl(var(--phenix-accent))]">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-sm border-b border-[hsl(var(--phenix-sage))] z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <div className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] tracking-tight">
                Phenix
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                <span className="font-medium text-[hsl(var(--phenix-charcoal))]">{claimId}</span> • {progress.total} Item{progress.total !== 1 ? 's' : ''}
              </div>
              <div className="text-xs text-[hsl(var(--phenix-charcoal-light))] mt-1">
                Progress: {progress.completed}/{progress.total} items ({progress.percentage}%)
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section - Full Viewport with proper padding for fixed header */}
      <section className="min-h-screen flex flex-col justify-center items-center relative px-4 sm:px-6 lg:px-8 pt-16">
        {/* Main Hero Content */}
        <div className="text-center max-w-4xl mx-auto space-y-8 py-4">
          {/* Personal Greeting */}
          <div className="space-y-4">
            <h1 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-[hsl(var(--phenix-charcoal))] leading-tight tracking-tight">
              Hi {customerName},<br />
              <span className="text-[hsl(var(--phenix-gold-dark))]">I'm Sophie</span>
            </h1>
            <p className="text-lg lg:text-xl xl:text-2xl text-[hsl(var(--phenix-charcoal-light))] font-light leading-relaxed max-w-2xl mx-auto">
              Your personal jewelry claims assistant. I'll make this <em className="text-[hsl(var(--phenix-charcoal))] font-medium">effortless</em> for you.
            </p>
          </div>

          {/* Value Proposition Card */}
          <Card className="max-w-3xl mx-auto shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
            <CardContent className="p-6 lg:p-8 space-y-6">
              <div className="text-center space-y-4">
                <h2 className="text-xl lg:text-2xl font-bold text-[hsl(var(--phenix-charcoal))]">
                  Your {itemCount} Item{itemCount !== 1 ? 's' : ''} • Stress-Free Process
                </h2>
                
                {/* Personal Assistant Features */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-[hsl(var(--phenix-sage))] rounded-full flex items-center justify-center flex-shrink-0">
                      <Mic className="w-5 h-5 text-[hsl(var(--phenix-charcoal))]" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-[hsl(var(--phenix-charcoal))]">Voice Chat</h3>
                      <p className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Just talk to me</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-[hsl(var(--phenix-sage))] rounded-full flex items-center justify-center flex-shrink-0">
                      <Save className="w-5 h-5 text-[hsl(var(--phenix-charcoal))]" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-[hsl(var(--phenix-charcoal))]">Auto-Save</h3>
                      <p className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Never lose progress</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-[hsl(var(--phenix-sage))] rounded-full flex items-center justify-center flex-shrink-0">
                      <Bell className="w-5 h-5 text-[hsl(var(--phenix-charcoal))]" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-[hsl(var(--phenix-charcoal))]">Smart Reminders</h3>
                      <p className="text-sm text-[hsl(var(--phenix-charcoal-light))]">I'll guide each step</p>
                    </div>
                  </div>
                </div>

                {/* Progress Indicator */}
                <div className="bg-[hsl(var(--phenix-accent))] rounded-xl p-4">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[hsl(var(--phenix-charcoal))] font-medium">{progress.statusText}</span>
                    <span className="text-[hsl(var(--phenix-charcoal-light))]">{progress.completed}/{progress.total} complete</span>
                  </div>
                  <div className="w-full bg-white rounded-full h-3 shadow-inner">
                    <div 
                      className="bg-gradient-to-r from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] h-3 rounded-full transition-all duration-500"
                      style={{ width: `${progress.percentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Primary CTA */}
          <div className="pt-6">
            <Button 
              onClick={handleStartClaim}
              disabled={isStarting || isLoading}
              className="bg-gradient-to-r from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] hover:from-[hsl(var(--phenix-gold-dark))] hover:to-[hsl(var(--phenix-gold))] text-[hsl(var(--phenix-charcoal))] text-lg lg:text-xl px-10 lg:px-12 py-4 lg:py-6 h-auto rounded-2xl shadow-2xl transform transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-[hsl(var(--phenix-gold))] font-bold tracking-wide disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              aria-label="Start the claims process with Sophie"
            >
              {isStarting || isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Starting Conversation...
                </>
              ) : (
                `Let's Chat, ${customerName}`
              )}
            </Button>
            <p className="text-[hsl(var(--phenix-charcoal-light))] mt-3 text-base">
              Takes 5-10 minutes • Completely secure
            </p>
          </div>
        </div>

        {/* Scroll Indicator - positioned lower to avoid text overlap */}
        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 animate-bounce">
          <ArrowDown className="w-5 h-5 text-[hsl(var(--phenix-charcoal-light))]" />
        </div>
      </section>

      {/* Below Fold Content */}
      <div className="bg-white">
        {/* How Sophie Works */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto text-center">
            <h2 className="text-4xl font-bold text-[hsl(var(--phenix-charcoal))] mb-4">How I Work With You</h2>
            <p className="text-xl text-[hsl(var(--phenix-charcoal-light))] mb-16 max-w-2xl mx-auto">
              Think of me as your granddaughter who happens to be really good with insurance claims
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              <div className="bg-gradient-to-br from-[hsl(var(--phenix-accent))] to-white rounded-3xl p-8 shadow-lg">
                <div className="w-16 h-16 bg-[hsl(var(--phenix-gold))] rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <MessageCircle className="w-8 h-8 text-[hsl(var(--phenix-charcoal))]" />
                </div>
                <h3 className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] mb-4">We Chat</h3>
                <p className="text-[hsl(var(--phenix-charcoal-light))] text-lg leading-relaxed">
                  I'll ask simple questions about each piece. Speak or type - whatever feels natural.
                </p>
              </div>
              
              <div className="bg-gradient-to-br from-[hsl(var(--phenix-sage))] to-white rounded-3xl p-8 shadow-lg">
                <div className="w-16 h-16 bg-[hsl(var(--phenix-gold))] rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Upload className="w-8 h-8 text-[hsl(var(--phenix-charcoal))]" />
                </div>
                <h3 className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] mb-4">Easy Evidence</h3>
                <p className="text-[hsl(var(--phenix-charcoal-light))] text-lg leading-relaxed">
                  Snap photos, share receipts, or just describe what happened. I make it simple.
                </p>
              </div>
              
              <div className="bg-gradient-to-br from-[hsl(var(--phenix-cream))] to-white rounded-3xl p-8 shadow-lg">
                <div className="w-16 h-16 bg-[hsl(var(--phenix-gold))] rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-8 h-8 text-[hsl(var(--phenix-charcoal))]" />
                </div>
                <h3 className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] mb-4">All Done</h3>
                <p className="text-[hsl(var(--phenix-charcoal-light))] text-lg leading-relaxed">
                  I'll package everything perfectly for the experts. You'll hear back soon.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Personal Touch */}
        <section className="bg-gradient-to-r from-[hsl(var(--phenix-sage))] to-[hsl(var(--phenix-accent))] py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-4xl font-bold text-[hsl(var(--phenix-charcoal))] mb-6">I'm Here Whenever You Need</h2>
            <div className="bg-white/90 rounded-3xl p-8 shadow-xl">
              <p className="text-xl text-[hsl(var(--phenix-charcoal-light))] leading-relaxed mb-8">
                Lost something precious? I understand how overwhelming this feels. I'll take care of all the paperwork while you focus on what matters. 
                You can pause anytime, and I'll remember exactly where we left off.
              </p>
              <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
                <a 
                  href="tel:+61-2-9876-5432" 
                  className="flex items-center gap-3 bg-[hsl(var(--phenix-charcoal))] text-white px-8 py-4 rounded-xl hover:bg-[hsl(var(--phenix-charcoal-light))] transition-colors text-lg font-medium"
                >
                  <Phone className="w-5 h-5" />
                  <span>Call: +61 2 9876 5432</span>
                </a>
                <a 
                  href="mailto:sophie@phenix.com" 
                  className="flex items-center gap-3 bg-[hsl(var(--phenix-gold))] text-[hsl(var(--phenix-charcoal))] px-8 py-4 rounded-xl hover:bg-[hsl(var(--phenix-gold-dark))] transition-colors text-lg font-medium"
                >
                  <Mail className="w-5 h-5" />
                  <span>sophie@phenix.com</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Trust Indicators */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-4xl font-bold text-[hsl(var(--phenix-charcoal))] mb-12">Why Trust Phenix</h2>
            <div className="bg-white rounded-3xl p-8 shadow-xl border border-[hsl(var(--phenix-sage))]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-[hsl(var(--phenix-charcoal-light))] text-lg">Expert jewelers with replacement discounts up to 40%</span>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-[hsl(var(--phenix-charcoal-light))] text-lg">Bank-level security for all your information</span>
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-[hsl(var(--phenix-charcoal-light))] text-lg">Trusted by {insurerName} and thousands of customers</span>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-[hsl(var(--phenix-charcoal-light))] text-lg">Average claim processed in 48 hours</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="bg-[hsl(var(--phenix-charcoal))] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4">
            <div className="flex justify-center space-x-8 text-sm">
              <a 
                href="mailto:sophie@phenix.com" 
                className="text-[hsl(var(--phenix-gold))] hover:text-white underline focus:outline-none focus:ring-2 focus:ring-[hsl(var(--phenix-gold))] rounded"
              >
                Contact Sophie
              </a>
              <a 
                href="#" 
                className="text-[hsl(var(--phenix-gold))] hover:text-white underline focus:outline-none focus:ring-2 focus:ring-[hsl(var(--phenix-gold))] rounded"
              >
                Privacy Policy
              </a>
            </div>
            <p className="text-sm text-gray-400">
              Phenix, in partnership with {insurerName}. Secure and confidential. © 2025
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PhenixEngagement;

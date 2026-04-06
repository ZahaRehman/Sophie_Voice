
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, TrendingUp } from 'lucide-react';

interface ClaimItem {
  name: string;
  completed: boolean;
  evidenceCount: number;
  evidenceTypes: string[];
}

interface ReplacementOption {
  id: string;
  name: string;
  originalItem: string;
  images: string[];
  price: string;
  upgradeValue: string;
  features: string[];
  customizationOptions: string[];
}

interface ComparisonViewProps {
  originalItems: ClaimItem[];
  replacementOptions: ReplacementOption[];
}

const ComparisonView = ({ originalItems, replacementOptions }: ComparisonViewProps) => {
  return (
    <div className="h-full overflow-y-auto space-y-8">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] mb-2">
          Your Upgrade Journey
        </h3>
        <p className="text-[hsl(var(--phenix-charcoal-light))]">
          See how we're transforming your collection with premium replacements
        </p>
      </div>

      {originalItems.map((originalItem, index) => {
        const replacement = replacementOptions[index];
        if (!replacement) return null;

        return (
          <Card key={originalItem.name} className="overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl text-[hsl(var(--phenix-charcoal))]">
                {originalItem.name} → {replacement.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                {/* Original Item */}
                <div className="text-center">
                  <div className="bg-gray-100 rounded-lg p-8 mb-4 h-48 flex items-center justify-center">
                    <div className="text-gray-400">
                      <div className="text-lg font-medium mb-2">Original {originalItem.name}</div>
                      <div className="text-sm">Based on your evidence</div>
                    </div>
                  </div>
                  <Badge variant="outline">Original</Badge>
                </div>

                {/* Arrow */}
                <div className="flex justify-center">
                  <div className="flex flex-col items-center">
                    <ArrowRight className="w-8 h-8 text-[hsl(var(--phenix-gold))] mb-2" />
                    <div className="text-center">
                      <div className="text-sm font-medium text-[hsl(var(--phenix-charcoal))]">
                        Premium Upgrade
                      </div>
                      <div className="text-xs text-green-600 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {replacement.upgradeValue}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Replacement Item */}
                <div className="text-center">
                  <div className="bg-[hsl(var(--phenix-accent))] rounded-lg p-2 mb-4 h-48 overflow-hidden">
                    <img
                      src={replacement.images[0]}
                      alt={replacement.name}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                  <Badge className="bg-[hsl(var(--phenix-gold))] text-white">
                    Premium
                  </Badge>
                </div>
              </div>

              {/* Upgrade Benefits */}
              <div className="mt-6 pt-6 border-t border-[hsl(var(--phenix-sage))]">
                <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))] mb-3">
                  What You're Getting
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {replacement.features.map((feature, featureIndex) => (
                    <div key={featureIndex} className="text-center p-3 bg-[hsl(var(--phenix-accent))] rounded-lg">
                      <div className="text-sm font-medium text-[hsl(var(--phenix-charcoal))]">
                        {feature}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Value Proposition */}
              <div className="mt-4 p-4 bg-gradient-to-r from-[hsl(var(--phenix-gold))]/10 to-[hsl(var(--phenix-gold))]/5 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-[hsl(var(--phenix-charcoal))]">
                      Replacement Value: {replacement.price}
                    </div>
                    <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                      Professional assessment & custom design included
                    </div>
                  </div>
                  <Badge className="bg-green-100 text-green-700">
                    {replacement.upgradeValue}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};

export default ComparisonView;

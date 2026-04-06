import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Star, ArrowRight, Calendar, MapPin, Phone, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductGallery from './ProductGallery';
import ComparisonView from './ComparisonView';
import DesignerShowcase from './DesignerShowcase';
import BookingInterface from './BookingInterface';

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

interface DesignerProfile {
  name: string;
  image: string;
  experience: string;
  specialties: string[];
  portfolio: string[];
  rating: number;
}

interface ReplacementPhaseProps {
  items: Array<{
    name: string;
    completed: boolean;
    evidenceCount: number;
    evidenceTypes: string[];
  }>;
  customerName: string;
  onBookConsultation: (date: Date, time: string) => void;
}

const ReplacementPhase = ({ items, customerName, onBookConsultation }: ReplacementPhaseProps) => {
  const [activeTab, setActiveTab] = useState('gallery');
  const [selectedItem, setSelectedItem] = useState(0);

  // Add debug logging to track data flow
  useEffect(() => {
    console.log('ReplacementPhase received items:', items);
    console.log('Completed items:', items.filter(item => item.completed));
  }, [items]);

  // Mock replacement options based on completed items
  const replacementOptions: ReplacementOption[] = items
    .filter(item => item.completed)
    .map((item, index) => ({
      id: `replacement-${index}`,
      name: `Premium ${item.name}`,
      originalItem: item.name,
      images: [
        'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800',
        'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=800',
        'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800'
      ],
      price: '$2,500 - $4,500',
      upgradeValue: '+25% value increase',
      features: ['Premium Materials', 'Custom Design', 'Lifetime Warranty', 'Expert Craftsmanship'],
      customizationOptions: ['Metal Type', 'Stone Selection', 'Size Adjustment', 'Engraving']
    }));

  console.log('Generated replacement options:', replacementOptions);

  const designer: DesignerProfile = {
    name: 'Isabella Chen',
    image: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=400',
    experience: '15+ years',
    specialties: ['Fine Jewelry', 'Custom Design', 'Vintage Restoration'],
    portfolio: [
      'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=300',
      'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=300',
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=300'
    ],
    rating: 4.9
  };

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-[hsl(var(--phenix-cream))] to-[hsl(var(--phenix-accent))]">
      {/* Header */}
      <div className="p-6 border-b border-[hsl(var(--phenix-sage))] bg-white/50 backdrop-blur-sm">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-[hsl(var(--phenix-charcoal))] mb-2">
            🎉 Claim Approved!
          </h2>
          <p className="text-lg text-[hsl(var(--phenix-charcoal-light))]">
            Congratulations {customerName}! Your personal designer has curated exclusive replacement options.
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-4 mx-6 mt-4">
            <TabsTrigger value="gallery">Product Gallery</TabsTrigger>
            <TabsTrigger value="comparison">Before & After</TabsTrigger>
            <TabsTrigger value="designer">Your Designer</TabsTrigger>
            <TabsTrigger value="booking">Book Consultation</TabsTrigger>
          </TabsList>
          
          <div className="flex-1 overflow-hidden p-6">
            <TabsContent value="gallery" className="h-full">
              {replacementOptions.length > 0 ? (
                <ProductGallery 
                  options={replacementOptions}
                  selectedItem={selectedItem}
                  onItemChange={setSelectedItem}
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <p className="text-[hsl(var(--phenix-charcoal-light))]">
                    No replacement options available. Please complete evidence collection first.
                  </p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="comparison" className="h-full">
              {replacementOptions.length > 0 ? (
                <ComparisonView 
                  originalItems={items.filter(item => item.completed)}
                  replacementOptions={replacementOptions}
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <p className="text-[hsl(var(--phenix-charcoal-light))]">
                    No comparison data available. Please complete evidence collection first.
                  </p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="designer" className="h-full">
              <DesignerShowcase designer={designer} />
            </TabsContent>
            
            <TabsContent value="booking" className="h-full">
              <BookingInterface 
                designerName={designer.name}
                onBookConsultation={onBookConsultation}
              />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};

export default ReplacementPhase;

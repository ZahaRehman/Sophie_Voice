
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight, Star, ArrowRight } from 'lucide-react';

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

interface ProductGalleryProps {
  options: ReplacementOption[];
  selectedItem: number;
  onItemChange: (index: number) => void;
}

const ProductGallery = ({ options, selectedItem, onItemChange }: ProductGalleryProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  if (options.length === 0) return null;
  
  const currentOption = options[selectedItem];

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % currentOption.images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + currentOption.images.length) % currentOption.images.length);
  };

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Image Gallery */}
      <Card className="h-full">
        <CardContent className="p-6 h-full flex flex-col">
          <div className="relative flex-1 bg-[hsl(var(--phenix-accent))] rounded-xl overflow-hidden">
            <img
              src={currentOption.images[currentImageIndex]}
              alt={currentOption.name}
              className="w-full h-full object-cover"
            />
            
            {/* Navigation buttons */}
            <Button
              variant="ghost"
              size="sm"
              onClick={prevImage}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-[hsl(var(--phenix-charcoal))]"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={nextImage}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-[hsl(var(--phenix-charcoal))]"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            
            {/* Image indicators */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
              {currentOption.images.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`w-3 h-3 rounded-full ${
                    index === currentImageIndex 
                      ? 'bg-[hsl(var(--phenix-gold))]' 
                      : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Product Details */}
      <Card className="h-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl text-[hsl(var(--phenix-charcoal))]">
              {currentOption.name}
            </CardTitle>
            <Badge className="bg-[hsl(var(--phenix-gold))] text-white">
              Premium Upgrade
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Pricing */}
          <div className="bg-[hsl(var(--phenix-accent))] rounded-lg p-4">
            <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
              Replacement Value
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))]">
              {currentOption.price}
            </div>
            <div className="text-sm text-green-600 font-medium">
              {currentOption.upgradeValue}
            </div>
          </div>

          {/* Features */}
          <div>
            <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))] mb-3">
              Premium Features
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {currentOption.features.map((feature, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  <Star className="w-4 h-4 text-[hsl(var(--phenix-gold))]" />
                  {feature}
                </div>
              ))}
            </div>
          </div>

          {/* Customization Options */}
          <div>
            <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))] mb-3">
              Customization Available
            </h4>
            <div className="flex flex-wrap gap-2">
              {currentOption.customizationOptions.map((option, index) => (
                <Badge key={index} variant="outline">
                  {option}
                </Badge>
              ))}
            </div>
          </div>

          {/* Item Navigation */}
          {options.length > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-[hsl(var(--phenix-sage))]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onItemChange(Math.max(0, selectedItem - 1))}
                disabled={selectedItem === 0}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous Item
              </Button>
              <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                {selectedItem + 1} of {options.length}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onItemChange(Math.min(options.length - 1, selectedItem + 1))}
                disabled={selectedItem === options.length - 1}
              >
                Next Item
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductGallery;

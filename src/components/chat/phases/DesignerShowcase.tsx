
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, Award, Users, Clock } from 'lucide-react';

interface DesignerProfile {
  name: string;
  image: string;
  experience: string;
  specialties: string[];
  portfolio: string[];
  rating: number;
}

interface DesignerShowcaseProps {
  designer: DesignerProfile;
}

const DesignerShowcase = ({ designer }: DesignerShowcaseProps) => {
  return (
    <div className="h-full overflow-y-auto space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] mb-2">
          Meet Your Personal Designer
        </h3>
        <p className="text-[hsl(var(--phenix-charcoal-light))]">
          Exclusively assigned to create your perfect replacement pieces
        </p>
      </div>

      {/* Designer Profile */}
      <Card>
        <CardContent className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Designer Photo & Basic Info */}
            <div className="text-center">
              <div className="w-48 h-48 mx-auto mb-4 rounded-full overflow-hidden bg-[hsl(var(--phenix-accent))]">
                <img
                  src={designer.image}
                  alt={designer.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <h4 className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] mb-2">
                {designer.name}
              </h4>
              <div className="flex items-center justify-center gap-2 mb-2">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.floor(designer.rating)
                          ? 'text-[hsl(var(--phenix-gold))] fill-current'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-medium text-[hsl(var(--phenix-charcoal))]">
                  {designer.rating}
                </span>
              </div>
              <Badge className="bg-[hsl(var(--phenix-gold))] text-white">
                Master Craftsperson
              </Badge>
            </div>

            {/* Designer Stats & Specialties */}
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-[hsl(var(--phenix-accent))] rounded-lg">
                  <Clock className="w-6 h-6 text-[hsl(var(--phenix-gold))] mx-auto mb-2" />
                  <div className="font-semibold text-[hsl(var(--phenix-charcoal))]">
                    {designer.experience}
                  </div>
                  <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                    Experience
                  </div>
                </div>
                <div className="text-center p-4 bg-[hsl(var(--phenix-accent))] rounded-lg">
                  <Award className="w-6 h-6 text-[hsl(var(--phenix-gold))] mx-auto mb-2" />
                  <div className="font-semibold text-[hsl(var(--phenix-charcoal))]">
                    12+
                  </div>
                  <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                    Awards
                  </div>
                </div>
              </div>

              <div>
                <h5 className="font-semibold text-[hsl(var(--phenix-charcoal))] mb-3">
                  Specializations
                </h5>
                <div className="flex flex-wrap gap-2">
                  {designer.specialties.map((specialty, index) => (
                    <Badge key={index} variant="outline">
                      {specialty}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-[hsl(var(--phenix-cream))] rounded-lg">
                <p className="text-sm text-[hsl(var(--phenix-charcoal))] italic">
                  "I believe every piece of jewelry tells a story. My mission is to create 
                  replacements that not only match your loss but enhance your collection 
                  with superior craftsmanship and personalized design."
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Portfolio Showcase */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[hsl(var(--phenix-gold))]" />
            Recent Creations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {designer.portfolio.map((image, index) => (
              <div key={index} className="aspect-square rounded-lg overflow-hidden bg-[hsl(var(--phenix-accent))]">
                <img
                  src={image}
                  alt={`Portfolio piece ${index + 1}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                />
              </div>
            ))}
          </div>
          <div className="mt-4 text-center">
            <p className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
              Each piece is meticulously crafted using traditional techniques combined with modern innovation
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Process Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Your Design Process</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { step: 1, title: 'Personal Consultation', desc: 'One-on-one discussion about your preferences and style' },
              { step: 2, title: 'Custom Design', desc: 'Unique sketches and 3D models created specifically for you' },
              { step: 3, title: 'Material Selection', desc: 'Choose from premium materials and gemstones' },
              { step: 4, title: 'Expert Crafting', desc: 'Handcrafted by master artisans in our atelier' },
              { step: 5, title: 'Final Delivery', desc: 'White-glove delivery with lifetime warranty' }
            ].map((item) => (
              <div key={item.step} className="flex items-start gap-4">
                <div className="w-8 h-8 bg-[hsl(var(--phenix-gold))] text-white rounded-full flex items-center justify-center text-sm font-bold">
                  {item.step}
                </div>
                <div>
                  <div className="font-medium text-[hsl(var(--phenix-charcoal))]">
                    {item.title}
                  </div>
                  <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DesignerShowcase;

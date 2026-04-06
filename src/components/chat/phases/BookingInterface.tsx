
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, Phone, Star, Check } from 'lucide-react';

interface BookingInterfaceProps {
  designerName: string;
  onBookConsultation: (date: Date, time: string) => void;
}

const BookingInterface = ({ designerName, onBookConsultation }: BookingInterfaceProps) => {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [isBooked, setIsBooked] = useState(false);

  // Mock available dates and times
  const availableDates = [
    { date: '2024-01-15', display: 'Mon, Jan 15' },
    { date: '2024-01-16', display: 'Tue, Jan 16' },
    { date: '2024-01-17', display: 'Wed, Jan 17' },
    { date: '2024-01-18', display: 'Thu, Jan 18' },
    { date: '2024-01-19', display: 'Fri, Jan 19' }
  ];

  const availableTimes = [
    '10:00 AM', '11:00 AM', '2:00 PM', '3:00 PM', '4:00 PM'
  ];

  const handleBooking = () => {
    if (selectedDate && selectedTime) {
      onBookConsultation(new Date(selectedDate), selectedTime);
      setIsBooked(true);
    }
  };

  if (isBooked) {
    return (
      <div className="h-full flex items-center justify-center">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-10 h-10 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] mb-4">
              Consultation Booked!
            </h3>
            <p className="text-lg text-[hsl(var(--phenix-charcoal-light))] mb-6">
              Your consultation with {designerName} is confirmed for{' '}
              <span className="font-semibold">
                {availableDates.find(d => d.date === selectedDate)?.display} at {selectedTime}
              </span>
            </p>
            <div className="bg-[hsl(var(--phenix-accent))] rounded-lg p-4 mb-6">
              <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))] mb-2">
                What to Expect:
              </h4>
              <ul className="text-left text-[hsl(var(--phenix-charcoal-light))] space-y-1">
                <li>• Personal style consultation (60 minutes)</li>
                <li>• Review of replacement options</li>
                <li>• Custom design discussion</li>
                <li>• Material and pricing walkthrough</li>
                <li>• Next steps planning</li>
              </ul>
            </div>
            <div className="flex gap-4 justify-center">
              <Button className="bg-[hsl(var(--phenix-gold))] hover:bg-[hsl(var(--phenix-gold))]/90 text-white">
                <Calendar className="w-4 h-4 mr-2" />
                Add to Calendar
              </Button>
              <Button variant="outline">
                <Phone className="w-4 h-4 mr-2" />
                Call if Questions
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))] mb-2">
          Book Your Consultation
        </h3>
        <p className="text-[hsl(var(--phenix-charcoal-light))]">
          Schedule a personal meeting with {designerName} at our exclusive showroom
        </p>
      </div>

      {/* Showroom Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[hsl(var(--phenix-gold))]" />
            Premium Design Studio
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))] mb-2">
                Location
              </h4>
              <p className="text-[hsl(var(--phenix-charcoal-light))] mb-4">
                123 Collins Street, Melbourne VIC 3000<br />
                Level 5, Designer Quarter
              </p>
              <div className="flex items-center gap-4 text-sm">
                <Badge variant="outline">🚗 Valet Parking</Badge>
                <Badge variant="outline">☕ Refreshments</Badge>
              </div>
            </div>
            <div className="bg-[hsl(var(--phenix-accent))] rounded-lg p-4">
              <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))] mb-2">
                What's Included
              </h4>
              <ul className="text-sm text-[hsl(var(--phenix-charcoal-light))] space-y-1">
                <li>• Private design consultation</li>
                <li>• Portfolio review session</li>
                <li>• Material samples viewing</li>
                <li>• Custom design sketching</li>
                <li>• Detailed quote preparation</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Date Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Your Preferred Date</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {availableDates.map((date) => (
              <Button
                key={date.date}
                variant={selectedDate === date.date ? "default" : "outline"}
                className={`p-4 h-auto flex flex-col ${
                  selectedDate === date.date 
                    ? 'bg-[hsl(var(--phenix-gold))] text-white' 
                    : ''
                }`}
                onClick={() => setSelectedDate(date.date)}
              >
                <Calendar className="w-4 h-4 mb-1" />
                {date.display}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Time Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Your Preferred Time</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
            {availableTimes.map((time) => (
              <Button
                key={time}
                variant={selectedTime === time ? "default" : "outline"}
                className={`p-3 ${
                  selectedTime === time 
                    ? 'bg-[hsl(var(--phenix-gold))] text-white' 
                    : ''
                }`}
                onClick={() => setSelectedTime(time)}
              >
                <Clock className="w-4 h-4 mr-2" />
                {time}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Booking Summary & Confirmation */}
      <Card>
        <CardHeader>
          <CardTitle>Consultation Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-[hsl(var(--phenix-sage))]">
              <span>Designer:</span>
              <span className="font-medium">{designerName}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[hsl(var(--phenix-sage))]">
              <span>Date:</span>
              <span className="font-medium">
                {selectedDate ? availableDates.find(d => d.date === selectedDate)?.display : 'Not selected'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[hsl(var(--phenix-sage))]">
              <span>Time:</span>
              <span className="font-medium">{selectedTime || 'Not selected'}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span>Duration:</span>
              <span className="font-medium">60 minutes</span>
            </div>
          </div>
          
          <Button
            className="w-full mt-6 bg-[hsl(var(--phenix-gold))] hover:bg-[hsl(var(--phenix-gold))]/90 text-white"
            onClick={handleBooking}
            disabled={!selectedDate || !selectedTime}
          >
            <Star className="w-4 h-4 mr-2" />
            Confirm Consultation Booking
          </Button>
          
          <p className="text-xs text-[hsl(var(--phenix-charcoal-light))] text-center mt-3">
            No commitment required. Free consultation with complimentary design sketches.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default BookingInterface;

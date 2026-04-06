import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

export const TestConnectionButton: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<string>('');

  const testConnection = async () => {
    setTesting(true);
    setResult('');
    
    try {
      console.log('Testing ElevenLabs connection...');
      
      // Try direct fetch first to test the function
      const response = await fetch(
        'https://hyqujtbpvmjaxkiupksd.functions.supabase.co/eleven_test_connection',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({})
        }
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('Test result:', data);
      setResult(JSON.stringify(data, null, 2));
      
    } catch (err) {
      console.error('Test failed:', err);
      setResult(`Failed: ${err}`);
      
      // Try with supabase invoke as fallback
      try {
        console.log('Trying with supabase invoke...');
        const { data, error } = await supabase.functions.invoke('eleven_test_connection', {
          body: {}
        });
        
        if (error) {
          setResult(`Supabase invoke error: ${JSON.stringify(error)}`);
        } else {
          setResult(`Supabase invoke success: ${JSON.stringify(data, null, 2)}`);
        }
      } catch (fallbackErr) {
        setResult(`Both methods failed. Direct: ${err}, Supabase: ${fallbackErr}`);
      }
    }
    
    setTesting(false);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md">
      <Button 
        onClick={testConnection} 
        disabled={testing}
        className="mb-2"
      >
        {testing ? 'Testing...' : 'Test ElevenLabs Connection'}
      </Button>
      {result && (
        <div className="bg-white border rounded-lg p-3 text-xs max-h-60 overflow-auto">
          <pre>{result}</pre>
        </div>
      )}
    </div>
  );
};
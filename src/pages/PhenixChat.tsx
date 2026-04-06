import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Mic, MicOff, Upload, Send, Phone, Mail, FileText, Expand, Square, Check, ChevronLeft, ChevronRight, Diamond, Gem, Star, Crown, Watch } from 'lucide-react';
import CallPanel from '@/components/chat/CallPanel';
import SummaryModal from '../components/chat/workspace/SummaryModal';

import ReplacementPhase from '../components/chat/phases/ReplacementPhase';
import ChatHeader from '@/components/chat/ChatHeader';
import ActionDock from '@/components/chat/flow/ActionDock';
import FlowBoard from '@/components/chat/flow/FlowBoard';
import DemoStepper from '@/components/chat/flow/DemoStepper';
import { getUserDisplayName } from '@/utils/storage';

interface Message {
  id: string;
  type: 'assistant' | 'user';  // Changed from 'ai' to 'assistant' to match DB constraint
  content: string;
  timestamp: Date;
  isTyping?: boolean;
}

interface Evidence {
  id: string;
  type: 'image' | 'document';
  name: string;
  url: string;
  uploadedAt: Date;
  itemName?: string;
}

interface ClaimItem {
  id: number;
  name: string;
  completed: boolean;
  icon: string;
  evidenceNeeded: string[];
  evidenceCollected: string[];
  initialInfo: string;
  evidenceCount: number;
  evidenceTypes: string[];
}

type ClaimPhase = 'evidence' | 'approved' | 'replacement' | 'booked';
type ActionType = 'button' | 'voice' | 'upload';

interface ConversationStage {
  content: string;
  actionType: ActionType;
  isPureText: boolean;
  buttonText?: string;
  mockDocuments?: string[];
  requiresUserAction: boolean;
}

interface ItemFlow {
  initial: ConversationStage;
  followUp: ConversationStage;
  upload: ConversationStage;
  confirmation: ConversationStage;
}

interface CompletionFlow {
  content: string;
  actionType: ActionType;
  isPureText: boolean;
  buttonText: string;
  requiresUserAction: boolean;
}

const PhenixChat = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const claimId = searchParams.get('claimId') || 'PHX-2025-12345';
  const itemCount = parseInt(searchParams.get('items') || '5');
  const storedUserName = getUserDisplayName();
  const customerName = searchParams.get('name') || storedUserName;
  const insurer = searchParams.get('insurer');

  // Convert items to useState so we can update completed status
  const [items, setItems] = useState<ClaimItem[]>([
    { 
      id: 1, 
      name: 'Diamond Ring', 
      completed: false, 
      icon: 'ring',
      evidenceNeeded: ['ownership_photo', 'written_statement', 'third_party_doc'],
      evidenceCollected: ['ownership_photo'],
      initialInfo: 'photo of ring (ownership_photo), theft incident noted',
      evidenceCount: 1,
      evidenceTypes: ['Photo']
    },
    { 
      id: 2, 
      name: 'Gold Necklace', 
      completed: false, 
      icon: 'necklace',
      evidenceNeeded: ['purchase_proof', 'ownership_photo', 'witness_statement'],
      evidenceCollected: ['purchase_proof'],
      initialInfo: 'partial receipt (purchase_proof), item listed',
      evidenceCount: 1,
      evidenceTypes: ['Receipt']
    },
    { 
      id: 3, 
      name: 'Silver Watch', 
      completed: false, 
      icon: 'watch',
      evidenceNeeded: ['valuation_doc', 'ownership_photo', 'written_statement'],
      evidenceCollected: ['valuation_doc'],
      initialInfo: 'valuation report (valuation_doc)',
      evidenceCount: 1,
      evidenceTypes: ['Valuation']
    }
  ]);

  const [currentItemIndex, setCurrentItemIndex] = useState(0);
  const [completedItems, setCompletedItems] = useState(0);
  const [claimPhase, setClaimPhase] = useState<ClaimPhase>('evidence');
  const [hasNotification, setHasNotification] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<string[]>([]);

  // Sophie's conversation flow with proper typing and requiresUserAction
  const conversationFlow: Record<number, ItemFlow> & { completion: CompletionFlow } = {
    1: { // Diamond Ring
      initial: {
        content: `Hello ${customerName}! I'm Sophie, your jewelry claims assistant. 👋\n\nI'm so sorry for your loss. We've received your claim for 3 jewelry items (Diamond Ring, Gold Necklace, Silver Watch).`,
        actionType: 'button',
        buttonText: 'Get Started',
        isPureText: true,
        requiresUserAction: true
      },
      followUp: {
        content: `Let's start with the Diamond Ring. I can see we have a photo of you wearing it. Please tell me:\n1. How did you acquire this ring?\n2. What's its condition, carat, and material?\n3. When and where did you purchase it?\n4. Do you have any receipts or documentation?\n\nYou can speak or type your response.`,
        actionType: 'voice',
        isPureText: false,
        requiresUserAction: true
      },
      upload: {
        content: `Thank you! The photo shows you wearing the ring, which helps prove ownership. Since there's no receipt, could you provide:\n- A written statement about the purchase, or\n- A police report number for the theft?`,
        actionType: 'upload',
        isPureText: false,
        mockDocuments: ['Written Statement - Diamond Ring Purchase.pdf', 'Police Report NSW-2025-9876.pdf'],
        requiresUserAction: true
      },
      confirmation: {
        content: `Great! Your details are:\n- 1-carat white gold ring\n- Good condition\n- Bought in 2018 for $3,000\n- Police report: NSW-2025-9876\n\nIs this information correct for the Diamond Ring?`,
        actionType: 'button',
        buttonText: '✓ Confirm Diamond Ring Details',
        isPureText: false,
        requiresUserAction: true
      }
    },
    2: { // Gold Necklace
      initial: {
        content: `Perfect! The Diamond Ring is verified. Let's move to your Gold Necklace.`,
        actionType: 'button',
        buttonText: 'Continue with Necklace',
        isPureText: true,
        requiresUserAction: true
      },
      followUp: {
        content: `We have a partial receipt. Please help me with:\n1. Material and weight details\n2. Current condition\n3. When and where you bought it\n4. Upload a photo of you wearing it if possible\n\nPlease share these details.`,
        actionType: 'voice',
        isPureText: false,
        requiresUserAction: true
      },
      upload: {
        content: `Thank you for the photo and details. Could a family member provide a statement to support this? For example, mentioning when they saw you wearing it at a special occasion.`,
        actionType: 'upload',
        isPureText: true,
        mockDocuments: ['Photo - Gold Necklace Ownership.jpg', 'Witness Statement - Son.pdf'],
        requiresUserAction: true
      },
      confirmation: {
        content: `Wonderful! Your Gold Necklace details:\n- 9-carat gold, 10 grams\n- Good condition\n- Bought at Prouds in 2020 for $800\n- Witness statement from your son\n\nIs this correct for the Gold Necklace?`,
        actionType: 'button',
        buttonText: '✓ Confirm Gold Necklace Details',
        isPureText: false,
        requiresUserAction: true
      }
    },
    3: { // Silver Watch
      initial: {
        content: `Excellent! The Gold Necklace is verified. Finally, let's check the Silver Watch.`,
        actionType: 'button',
        buttonText: 'Verify Watch Information',
        isPureText: true,
        requiresUserAction: true
      },
      followUp: {
        content: `We have a valuation report. Please confirm:\n1. Material and brand details\n2. Current condition\n3. Purchase date and location\n4. Upload a photo of you wearing it\n\nPlease verify these details match the valuation.`,
        actionType: 'voice',
        isPureText: false,
        requiresUserAction: true
      },
      upload: {
        content: `The photo and valuation report confirm ownership. Could you provide a brief written statement for extra support about the purchase?`,
        actionType: 'upload',
        isPureText: true,
        mockDocuments: ['Photo - Silver Watch Ownership.jpg', 'Written Statement - Watch Purchase.pdf'],
        requiresUserAction: true
      },
      confirmation: {
        content: `Wonderful! Your Silver Watch details:\n- Stainless steel Rolex\n- Excellent condition\n- Bought in 2019 for $5,000\n- Written statement provided\n\nIs this correct for the Silver Watch?`,
        actionType: 'button',
        buttonText: '✓ Confirm Silver Watch Details',
        isPureText: false,
        requiresUserAction: true
      }
    },
    completion: {
      content: `Congratulations, ${customerName}! All 3 items are verified! 🎉\n\nYour evidence collection is complete:\n- Diamond Ring: Photo + Police report + Written statement\n- Gold Necklace: Receipt + Photo + Witness statement\n- Silver Watch: Valuation + Photo + Written statement\n\nYour claim evidence has been submitted for review. You'll receive an update about replacement options soon. We're here if you need us!`,
      actionType: 'button',
      buttonText: 'Check My Summary',
      isPureText: false,
      requiresUserAction: true
    }
  };

  // Initial message
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'assistant',  // Changed from 'ai' to 'assistant'
      content: conversationFlow[1].initial.content,
      timestamp: new Date(),
    },
  ]);

  const [currentStep, setCurrentStep] = useState(1);
  const [conversationStage, setConversationStage] = useState<'initial' | 'followUp' | 'upload' | 'confirmation'>('initial');
  const totalSteps = 15; // Total conversation steps
  const [isTyping, setIsTyping] = useState(false);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isChatMinimized, setIsChatMinimized] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isAllCompleted, setIsAllCompleted] = useState(false);

  // SEO
  useEffect(() => {
    document.title = 'Phenix Chat — Voice Claims Assistant';
    let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'Voice-first jewelry insurance claims assistant with multi-modal evidence collection.');
  }, []);

  // Auto-hide chat when action buttons are clicked in ActionSpace
  const handleActionSpaceClick = () => {
    setIsChatMinimized(true);
  };
  const handleMicClick = () => {
    setIsVoiceActive(!isVoiceActive);
    handleActionSpaceClick(); // Hide chat when any ActionSpace element is used
    
    if (isVoiceActive) {
      setRecordingTime(0);
      // Simulate voice message processing and generate AI response
      setTimeout(() => {
        const currentItem = items[currentItemIndex];
        const voiceMessage = `Voice recording: I want to provide information about my ${currentItem?.name || 'item'}.`;
        handleSendMessage(voiceMessage);
      }, 500);
    }
  };

  // Icon mapping for items
  const getItemIcon = (iconName: string) => {
    const icons = {
      ring: Diamond,
      necklace: Gem,
      earrings: Star,
      bracelet: Crown,
      watch: Watch
    };
    return icons[iconName as keyof typeof icons] || Diamond;
  };

  const handleActionButton = () => {
    handleActionSpaceClick(); // Hide chat when button is clicked
    
    if (isAllCompleted) {
      // Handle completion button click
      const completionMessage: Message = {
        id: Date.now().toString(),
        type: 'user',
        content: `Clicked: ${conversationFlow.completion.buttonText}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, completionMessage]);
      
      // Open summary modal
      setSummaryModalOpen(true);
      return;
    }
    
    // Add user message to history
    const currentItemFlow = conversationFlow[currentItemIndex + 1];
    const currentStageData = currentItemFlow[conversationStage];
    const buttonText = currentStageData.buttonText || 'Continue';
    
    const buttonClickMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: `Clicked: ${buttonText}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, buttonClickMessage]);
    
    // Advance to next stage
    if (conversationStage === 'initial') {
      setConversationStage('followUp');
      const followUpData = currentItemFlow.followUp;
      const followUpMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: followUpData.content,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, followUpMessage]);
    } else if (conversationStage === 'confirmation') {
      handleConfirmItem();
    }
  };

  const handleConfirmItem = () => {
    handleActionSpaceClick(); // Hide chat when button is clicked
    
    // Add user message to history
    const confirmMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: `Confirmed details for ${items[currentItemIndex]?.name}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, confirmMessage]);
    
    // Update the completed status of the current item
    setItems(prevItems => 
      prevItems.map((item, index) => 
        index === currentItemIndex 
          ? { ...item, completed: true }
          : item
      )
    );
    
    const currentItem = items[currentItemIndex];
    setCompletedItems(prev => prev + 1);
    
    if (currentItemIndex < items.length - 1) {
      // Move to next item
      setCurrentItemIndex(prev => prev + 1);
      setConversationStage('initial');
      
      const nextItemIndex = currentItemIndex + 1;
      const flowItem = conversationFlow[nextItemIndex + 1];
      const nextMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: flowItem.initial.content,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, nextMessage]);
    } else {
      // All items completed - show completion message
      const completionMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: conversationFlow.completion.content,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, completionMessage]);
      setIsAllCompleted(true);
      setClaimPhase('approved');
      
      // Simulate notification for replacement phase
      setTimeout(() => {
        setHasNotification(true);
      }, 3000);
    }
  };

  const handleUpload = (files: FileList | null) => {
    if (!files) return;
    
    handleActionSpaceClick(); // Hide chat when upload is used
    
    const fileNames = Array.from(files).map(file => file.name);
    setPendingUploads(prev => [...prev, ...fileNames]);
    
    // Add user message to history showing what was uploaded
    const userUploadMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: `Uploaded ${fileNames.length} file(s): ${fileNames.join(', ')}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userUploadMessage]);
    
    // Add files to evidence as well
    handleFileUpload(files);
    
    // Add mock documents to chat history
    const currentItemFlow = conversationFlow[currentItemIndex + 1];
    const mockDocs = currentItemFlow.upload.mockDocuments || [];
    if (mockDocs.length > 0) {
      const mockUploadMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: `I've also added these documents from your file: ${mockDocs.join(', ')}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, mockUploadMessage]);
    }
    
    // Simulate upload success and advance to confirmation
    setTimeout(() => {
      const uploadMessage: Message = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: `Thank you! I've received your ${fileNames.length} file(s): ${fileNames.join(', ')}. This helps support your claim.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, uploadMessage]);
      setPendingUploads([]);
      
      // Advance to confirmation stage
      setConversationStage('confirmation');
      const confirmationData = currentItemFlow.confirmation;
      
      setTimeout(() => {
        const confirmationMessage: Message = {
          id: (Date.now() + 3).toString(),
          type: 'assistant',  // Changed from 'ai' to 'assistant'
          content: confirmationData.content,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, confirmationMessage]);
      }, 1000);
    }, 2000);
  };

  const handleSkipUpload = () => {
    handleActionSpaceClick(); // Hide chat when skip is clicked
    
    // Add user message to history
    const skipMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: `Skipped document upload - no additional documents available`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, skipMessage]);
    
    // Still add mock documents to history even if skipped
    const currentItemFlow = conversationFlow[currentItemIndex + 1];
    const mockDocs = currentItemFlow.upload.mockDocuments || [];
    if (mockDocs.length > 0) {
      const mockUploadMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: `I found these documents in your file: ${mockDocs.join(', ')}. These will be used to support your claim.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, mockUploadMessage]);
    }
    
    // Advance to confirmation stage
    setConversationStage('confirmation');
    const confirmationData = currentItemFlow.confirmation;
    
    setTimeout(() => {
      const confirmationMessage: Message = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: confirmationData.content,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, confirmationMessage]);
    }, 1500);
  };

  const handleNotificationClick = () => {
    setHasNotification(false);
    setClaimPhase('replacement');
    
    const replacementMessage: Message = {
      id: Date.now().toString(),
      type: 'assistant',  // Changed from 'ai' to 'assistant'
      content: `Great news, ${customerName}! 🎉\n\nYour claim has been approved! We've reviewed all your evidence and your 3 items qualify for replacement.\n\nTotal claim value: $15,000\n\nYou can choose:\n• Full replacement with premium options\n• Cash settlement of $10,000\n\nWould you like to explore replacement options or book a consultation call?`,
      timestamp: new Date(),
    };
    
    setMessages([replacementMessage]);
  };

  const handleSendMessage = async (content: string) => {
    if (!content.trim()) return;

    console.log('handleSendMessage called with:', content);
    console.log('Current conversation stage:', conversationStage);

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    // Simulate AI response delay
    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: generateAIResponse(content),
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
      setCurrentStep(prev => Math.min(prev + 1, totalSteps));
      
      // Only advance to upload stage if we're in followUp stage and user provided voice/text input
      if (conversationStage === 'followUp') {
        console.log('Advancing from followUp to upload stage');
        setConversationStage('upload');
        
        // Show upload stage message
        const currentItemFlow = conversationFlow[currentItemIndex + 1];
        const uploadData = currentItemFlow.upload;
        
        setTimeout(() => {
          const uploadMessage: Message = {
            id: (Date.now() + 2).toString(),
            type: 'assistant',  // Changed from 'ai' to 'assistant'
            content: uploadData.content,
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, uploadMessage]);
        }, 1500);
      }
    }, 1000 + Math.random() * 2000);
  };

  // Demo voice advance: progress from followUp (voice) to upload stage and show upload prompt
  const handleVoiceAdvance = () => {
    // Add a subtle user-side "speaking done" note for transcript
    const doneMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: 'Voice answer provided.',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, doneMessage]);

    // Transition to upload stage and show AI prompt
    const currentItemFlow = conversationFlow[currentItemIndex + 1];
    const uploadData = currentItemFlow.upload;

    setConversationStage('upload');
    setTimeout(() => {
      const uploadMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',  // Changed from 'ai' to 'assistant'
        content: uploadData.content,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, uploadMessage]);
    }, 500);
  };
  
  // Demo stepper controls
  const handleDemoNext = () => {
    if (claimPhase === 'replacement' || claimPhase === 'booked') return;
    if (isAllCompleted) {
      setSummaryModalOpen(true);
      return;
    }
    if (conversationStage === 'initial') {
      handleActionButton();
    } else if (conversationStage === 'followUp') {
      handleVoiceAdvance();
    } else if (conversationStage === 'upload') {
      handleSkipUpload();
    } else if (conversationStage === 'confirmation') {
      handleConfirmItem();
    }
  };

  const handleDemoBack = () => {
    if (claimPhase === 'replacement' || claimPhase === 'booked' || isAllCompleted) return;
    const flow = conversationFlow[currentItemIndex + 1];
    if (conversationStage === 'confirmation') {
      setConversationStage('upload');
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), type: 'assistant', content: flow.upload.content, timestamp: new Date() }]);
    } else if (conversationStage === 'upload') {
      setConversationStage('followUp');
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), type: 'assistant', content: flow.followUp.content, timestamp: new Date() }]);
    } else if (conversationStage === 'followUp') {
      setConversationStage('initial');
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), type: 'assistant', content: flow.initial.content, timestamp: new Date() }]);
    }
  };

  // Hotkeys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'n' || e.key === 'N') handleDemoNext();
      if (e.key === 'b' || e.key === 'B') handleDemoBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [conversationStage, currentItemIndex, isAllCompleted, claimPhase]);

  const generateAIResponse = (userMessage: string): string => {
    const currentItem = currentItemIndex + 1;
    
    if (claimPhase === 'replacement') {
      return "Thank you for your interest in the replacement options! I'll connect you with our specialist team to discuss the best choices for your jewelry collection.";
    }
    
    const responses = [
      "Thank you for that information! Let me review the details of your jewelry piece.",
      "I can see you've provided some helpful details. Let me ask a follow-up question to complete this section.",
      "Perfect! That matches what we have on file. Let me verify a few more details.",
      "Great! I've noted those details. Now, could you tell me about the condition of the item?",
      "Thank you for sharing that information. It helps support your claim significantly.",
      "Excellent! Your details are very thorough. Let me process this information.",
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const handleFileUpload = (files: FileList) => {
    Array.from(files).forEach(file => {
      const newEvidence: Evidence = {
        id: Date.now().toString() + Math.random(),
        type: file.type.startsWith('image/') ? 'image' : 'document',
        name: file.name,
        url: URL.createObjectURL(file),
        uploadedAt: new Date(),
        itemName: items[currentItemIndex]?.name || 'General'
      };
      setEvidence(prev => [...prev, newEvidence]);
    });
  };

  const handleVoiceToggle = () => {
    handleMicClick(); // Use the main mic click handler
  };

  const handleVoiceDisrupt = () => {
    // Show confirmation dialog when voice is disrupted by typing
    const shouldCancelRecording = window.confirm(
      "You're currently recording. Do you want to:\n\n" +
      "OK - Cancel recording and continue typing\n" +
      "Cancel - Keep both recording and text input"
    );
    
    if (shouldCancelRecording) {
      setIsVoiceActive(false);
      setRecordingTime(0);
    }
  };

  const handleBack = () => {
    navigate('/');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  const handleBookConsultation = (date: Date, time: string) => {
    setClaimPhase('booked');
    const bookingMessage: Message = {
      id: Date.now().toString(),
      type: 'assistant',  // Changed from 'ai' to 'assistant'
      content: `Perfect! Your consultation with Isabella Chen is confirmed for ${date.toLocaleDateString()} at ${time}. You'll receive a confirmation email with all the details. I'm so excited for you to see these exclusive pieces in person!`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, bookingMessage]);
  };

  // Get current action type
  const getCurrentActionType = (): ActionType => {
    // Completion has priority to show summary CTA
    if (isAllCompleted) {
      return 'button';
    }

    // During replacement we don't use ActionSpace content; keep harmless default
    if (claimPhase === 'replacement') {
      return 'voice';
    }
    
    const currentItemFlow = conversationFlow[currentItemIndex + 1];
    if (currentItemFlow && conversationStage in currentItemFlow) {
      return currentItemFlow[conversationStage].actionType;
    }
    
    return 'voice'; // Default fallback
  };

  // Recording timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isVoiceActive) {
      interval = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isVoiceActive]);

  const currentItem = items[currentItemIndex];
  const currentActionType = getCurrentActionType();
  const perItemStages = 4;
  const stageCount = items.length * perItemStages + 1;
  const stageIndexMap: Record<'initial'|'followUp'|'upload'|'confirmation', number> = { initial: 0, followUp: 1, upload: 2, confirmation: 3 };
  const activeStage = isAllCompleted ? (items.length * perItemStages) : (currentItemIndex * perItemStages + stageIndexMap[conversationStage]);
  // Improved content length detection for scrolling
  const isContentLong = () => {
    if (isAllCompleted) {
      return conversationFlow.completion.content.length > 300; // Reduced threshold
    }
    
    const currentItemFlow = conversationFlow[currentItemIndex + 1];
    if (currentItemFlow && conversationStage in currentItemFlow) {
      return currentItemFlow[conversationStage].content.length > 300; // Reduced threshold
    }
    
    return false;
  };

  const renderRightPanel = () => {
    if (claimPhase === 'replacement' || claimPhase === 'booked') {
      console.log('Rendering ReplacementPhase with items:', items);
      console.log('Completed items:', items.filter(item => item.completed));
      return (
        <ReplacementPhase 
          items={items}
          customerName={customerName}
          onBookConsultation={handleBookConsultation}
        />
      );
    }

    // Evidence collection phase using FlowBoard + ActionDock
    const currentStageData = isAllCompleted
      ? conversationFlow.completion
      : conversationFlow[currentItemIndex + 1][conversationStage];

    const currentContent = currentStageData.content;
    const isPureText = currentStageData.isPureText;

    return (
      <div className="h-full flex flex-col">
        <FlowBoard
          items={items}
          currentItemIndex={currentItemIndex}
          customerName={customerName}
          currentContent={currentContent}
          isPureText={isPureText}
          isTyping={isTyping}
        />

        <ActionDock
          actionType={isAllCompleted ? 'button' : currentStageData.actionType}
          buttonText={isAllCompleted ? conversationFlow.completion.buttonText : currentStageData.buttonText}
          onPrimary={handleActionButton}
          onVoiceContinue={handleVoiceAdvance}
          onUpload={handleUpload}
          onSkipUpload={handleSkipUpload}
          recordingTime={recordingTime}
        />
      </div>
    );
  };

  // Mock communications data
  const mockCommunications = [
    {
      id: '1',
      type: 'chat' as const,
      timestamp: new Date(),
      summary: 'Initial claim discussion with Sophie',
      content: 'Started discussing the jewelry claim with AI assistant Sophie. Provided initial details about the stolen items.',
      important: true,
      from: customerName,
      to: 'Sophie (AI Assistant)'
    }
  ];

  return (
    <div className="h-screen w-screen bg-gradient-to-br from-[hsl(var(--phenix-cream))] to-[hsl(var(--phenix-accent))] flex flex-col overflow-hidden fixed inset-0">
      {/* Header */}
      <div className="flex-shrink-0">
        <ChatHeader
          claimId={claimId}
          itemCount={items.length}
          currentStep={currentStep}
          totalSteps={totalSteps}
          customerName={customerName}
          currentItem={currentItem}
          claimPhase={claimPhase}
          completedItems={completedItems}
          hasNotification={hasNotification}
          onBack={handleBack}
          onOpenSummary={() => setSummaryModalOpen(true)}
          onNotificationClick={handleNotificationClick}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side - Chat Area */}
        <div className={`${isChatMinimized ? 'w-12' : 'w-96'} transition-all duration-300 ease-in-out flex flex-col border-r border-[hsl(var(--phenix-sage))] bg-white/30 backdrop-blur-sm overflow-hidden relative`}>
          {/* Collapse/Expand Toggle Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsChatMinimized(!isChatMinimized)}
            className="absolute top-2 right-2 z-10 text-[hsl(var(--phenix-charcoal))] hover:bg-[hsl(var(--phenix-gold))]/20 h-10 w-10 p-0"
          >
            {isChatMinimized ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </Button>

            <CallPanel
              messages={messages}
              isConnected={true}
              stageCount={stageCount}
              activeStage={activeStage}
            />
        </div>
        
        {/* Right Side - Preview Area */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white/20 backdrop-blur-sm">
          {renderRightPanel()}
        </div>
      </div>

      {/* Summary Modal */}
      <SummaryModal
        open={summaryModalOpen}
        onOpenChange={setSummaryModalOpen}
        claimId={claimId}
      />

      {/* Demo Stepper */}
      <DemoStepper onNext={handleDemoNext} onBack={handleDemoBack} />
    </div>
  );
};

export default PhenixChat;

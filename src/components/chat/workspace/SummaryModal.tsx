
import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Image, 
  Download, 
  Eye, 
  Phone, 
  Mail, 
  MessageSquare, 
  Clock, 
  Star,
  CheckCircle,
  Circle,
  User,
  Calendar,
  DollarSign,
  Shield,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { useClaimDetails } from '@/hooks/useClaimDetails';
import { Evidence as ApiEvidence, ClaimItemDetails, ConversationDetails } from '@/types/claim-details';

interface SummaryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  claimId: string;
  tenantSlug?: string;
}

const SummaryModal = ({ 
  open, 
  onOpenChange, 
  claimId,
  tenantSlug
}: SummaryModalProps) => {
  const [activeTab, setActiveTab] = useState('overview');
  
  // Fetch claim details from API
  const { claimDetails, loading, error, refetch } = useClaimDetails(
    open ? claimId : null, // Only fetch when modal is open
    tenantSlug,
    open // Only enabled when modal is open
  );

  // Transform API data for display
  const displayData = useMemo(() => {
    if (!claimDetails) {
      return {
        customerName: '',
        insurer: '',
        items: [],
        evidence: [],
        communications: [],
        completedItems: 0,
        progressPercentage: 0,
        groupedEvidence: {} as Record<string, ApiEvidence[]>,
      };
    }

    const customerName = claimDetails.claimantName || 'Unknown';
    const insurer = claimDetails.insurerName || 'Unknown';
    
    // Transform items
    const items = claimDetails.items.map((item) => {
      const isCompleted = item.status === 'approved' || item.evaluations.some(e => e.evaluationStatus === 'approved');
      return {
        id: item.id,
        name: item.description || item.category || `Item ${item.itemNumber}`,
        completed: isCompleted,
        evidenceCount: item.evidence.length,
        evidenceTypes: Array.from(new Set(item.evidence.map(e => e.evidenceType).filter(Boolean))),
        itemDetails: item,
      };
    });

    const completedItems = items.filter(item => item.completed).length;
    const progressPercentage = items.length > 0 ? Math.round((completedItems / items.length) * 100) : 0;

    // Flatten all evidence with item names
    const allEvidence: (ApiEvidence & { itemName?: string })[] = [];
    claimDetails.items.forEach((item) => {
      item.evidence.forEach((evidence) => {
        allEvidence.push({
          ...evidence,
          itemName: item.description || item.category || `Item ${item.itemNumber}`,
        });
      });
    });

    // Group evidence by item
    const groupedEvidence = allEvidence.reduce((acc, file) => {
      const itemName = file.itemName || 'General';
      if (!acc[itemName]) acc[itemName] = [];
      acc[itemName].push(file);
      return acc;
    }, {} as Record<string, ApiEvidence[]>);

    // Transform conversations to communications
    const communications = claimDetails.conversations.flatMap((conv) => {
      return conv.messages.map((msg) => ({
        id: `${conv.id}-${msg.id}`,
        type: msg.messageType === 'user' ? 'chat' as const : 
              msg.messageType === 'assistant' ? 'chat' as const : 'chat' as const,
        timestamp: new Date(msg.createdAt),
        summary: msg.messageType === 'user' ? 'User Message' : 'Assistant Response',
        content: msg.content,
        important: false,
        from: msg.messageType === 'user' ? claimDetails.claimantName || undefined : undefined,
        to: msg.messageType === 'assistant' ? 'Assistant' : undefined,
      }));
    });

    return {
      customerName,
      insurer,
      items,
      evidence: allEvidence,
      communications,
      completedItems,
      progressPercentage,
      groupedEvidence,
      claimData: claimDetails,
    };
  }, [claimDetails]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'phone': return <Phone className="w-4 h-4" />;
      case 'email': return <Mail className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'phone': return 'bg-green-100 text-green-700';
      case 'email': return 'bg-blue-100 text-blue-700';
      default: return 'bg-purple-100 text-purple-700';
    }
  };

  // Loading state
  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-3xl font-bold text-[hsl(var(--phenix-charcoal))] flex items-center gap-3">
              📋 Claim Summary - {claimId}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader2 className="w-12 h-12 animate-spin text-[hsl(var(--phenix-gold))] mx-auto mb-4" />
              <p className="text-[hsl(var(--phenix-charcoal))]">Loading claim details...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Error state
  if (error) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-3xl font-bold text-[hsl(var(--phenix-charcoal))] flex items-center gap-3">
              📋 Claim Summary - {claimId}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-[hsl(var(--phenix-charcoal))] mb-4">{error}</p>
              <Button onClick={refetch} variant="outline">
                Retry
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const {
    customerName,
    insurer,
    items,
    evidence,
    communications,
    completedItems,
    progressPercentage,
    groupedEvidence,
    claimData,
  } = displayData;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-3xl font-bold text-[hsl(var(--phenix-charcoal))] flex items-center gap-3">
            📋 Claim Summary - {claimId}
          </DialogTitle>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="files">Files & Evidence</TabsTrigger>
            <TabsTrigger value="communications">Communications</TabsTrigger>
            <TabsTrigger value="help">Help & Support</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-6">
            {/* Comprehensive Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[hsl(var(--phenix-gold))]" />
                  Complete Claim Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Basic Information Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-[hsl(var(--phenix-accent))]/30 rounded-lg">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-[hsl(var(--phenix-charcoal-light))]">
                      <User className="w-4 h-4" />
                      Customer
                    </div>
                    <p className="font-semibold text-[hsl(var(--phenix-charcoal))]">{customerName}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-[hsl(var(--phenix-charcoal-light))]">
                      <Shield className="w-4 h-4" />
                      Insurer
                    </div>
                    <p className="font-semibold text-[hsl(var(--phenix-charcoal))]">{insurer}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-[hsl(var(--phenix-charcoal-light))]">
                      <Calendar className="w-4 h-4" />
                      Date Created
                    </div>
                    <p className="font-semibold text-[hsl(var(--phenix-charcoal))]">
                      {claimData?.createdAt ? new Date(claimData.createdAt).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Progress Overview */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))] flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    Progress Overview
                  </h4>
                  <div className="flex items-center justify-between">
                    <span className="text-[hsl(var(--phenix-charcoal))]">Overall Progress</span>
                    <span className="font-bold text-[hsl(var(--phenix-charcoal))]">{progressPercentage}%</span>
                  </div>
                  <Progress value={progressPercentage} className="h-3" />
                  <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                    {completedItems} of {items.length} items completed
                  </div>
                </div>

                {/* Items Status */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))]">Items Status</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 rounded-lg border border-[hsl(var(--phenix-sage))]">
                        <div className="flex items-center gap-3">
                          {item.completed ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : (
                            <Circle className="w-5 h-5 text-[hsl(var(--phenix-sage))]" />
                          )}
                          <span className="font-medium text-[hsl(var(--phenix-charcoal))]">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={item.completed ? "default" : "secondary"}>
                            {item.completed ? "Complete" : "Pending"}
                          </Badge>
                          <span className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                            {item.evidenceCount} files
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Evidence Summary */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-[hsl(var(--phenix-charcoal))] flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Evidence Summary
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="p-3 bg-white rounded-lg border border-[hsl(var(--phenix-sage))]">
                      <div className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))]">{evidence.length}</div>
                      <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Total Files</div>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-[hsl(var(--phenix-sage))]">
                      <div className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))]">
                        {evidence.filter(e => e.evidenceType === 'photo').length}
                      </div>
                      <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Photos</div>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-[hsl(var(--phenix-sage))]">
                      <div className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))]">
                        {evidence.filter(e => e.evidenceType === 'document' || e.evidenceType === 'receipt' || e.evidenceType === 'appraisal').length}
                      </div>
                      <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Documents</div>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-[hsl(var(--phenix-sage))]">
                      <div className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))]">{communications.length}</div>
                      <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Communications</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="files" className="space-y-6">
            {Object.keys(groupedEvidence).length === 0 ? (
              <div className="text-center py-8 text-[hsl(var(--phenix-charcoal-light))]">
                <FileText className="w-16 h-16 mx-auto mb-4 text-[hsl(var(--phenix-sage))]" />
                <p className="text-lg">No files uploaded yet</p>
              </div>
            ) : (
              Object.entries(groupedEvidence).map(([itemName, files]) => (
                <Card key={itemName}>
                  <CardHeader>
                    <CardTitle>{itemName}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {files.map((file) => {
                        const isImage = file.evidenceType === 'photo' || file.evidenceType === 'video';
                        const fileName = file.filePath?.split('/').pop() || `Evidence ${file.id}`;
                        const uploadDate = file.createdAt ? new Date(file.createdAt) : new Date();
                        
                        return (
                          <div key={file.id} className="bg-white rounded-lg border border-[hsl(var(--phenix-sage))] p-4">
                            <div className="flex items-start gap-3">
                              <div className="w-12 h-12 bg-[hsl(var(--phenix-accent))] rounded-lg flex items-center justify-center">
                                {isImage ? (
                                  <Image className="w-6 h-6 text-[hsl(var(--phenix-charcoal))]" />
                                ) : (
                                  <FileText className="w-6 h-6 text-[hsl(var(--phenix-charcoal))]" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-[hsl(var(--phenix-charcoal))] truncate">{fileName}</p>
                                <p className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                                  {uploadDate.toLocaleDateString()}
                                </p>
                                <Badge variant="outline" className="mt-1 text-xs">
                                  {file.evidenceType || 'Unknown'}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex gap-2 mt-3">
                              {file.signedUrl && (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline" 
                                    className="flex-1"
                                    onClick={() => window.open(file.signedUrl || undefined, '_blank')}
                                  >
                                    <Eye className="w-4 h-4 mr-1" />
                                    View
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => {
                                      if (file.signedUrl) {
                                        const link = document.createElement('a');
                                        link.href = file.signedUrl;
                                        link.download = fileName;
                                        link.click();
                                      }
                                    }}
                                  >
                                    <Download className="w-4 h-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
          
          <TabsContent value="communications" className="space-y-4">
            {communications.length === 0 ? (
              <div className="text-center py-8 text-[hsl(var(--phenix-charcoal-light))]">
                <MessageSquare className="w-16 h-16 mx-auto mb-4 text-[hsl(var(--phenix-sage))]" />
                <p className="text-lg">No communication records yet</p>
              </div>
            ) : (
              communications.map((comm) => (
                <Card key={comm.id} className={comm.important ? 'border-[hsl(var(--phenix-gold))]' : ''}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${getTypeColor(comm.type)}`}>
                          {getTypeIcon(comm.type)}
                        </div>
                        <div>
                          <h4 className="font-medium text-[hsl(var(--phenix-charcoal))]">{comm.summary}</h4>
                          <div className="flex items-center gap-2 text-sm text-[hsl(var(--phenix-charcoal-light))]">
                            <Clock className="w-3 h-3" />
                            {comm.timestamp.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <Badge className={getTypeColor(comm.type)}>{comm.type}</Badge>
                    </div>
                    <p className="text-[hsl(var(--phenix-charcoal))] text-sm">{comm.content}</p>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
          
          <TabsContent value="help" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Emergency Support</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[hsl(var(--phenix-gold))]" />
                  <div>
                    <p className="font-medium text-[hsl(var(--phenix-charcoal))]">24/7 Claims Hotline</p>
                    <a href="tel:+61-2-9876-5432" className="text-[hsl(var(--phenix-gold))] hover:underline">
                      +61 2 9876 5432
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-[hsl(var(--phenix-gold))]" />
                  <div>
                    <p className="font-medium text-[hsl(var(--phenix-charcoal))]">Claims Email</p>
                    <a href="mailto:claims@phenix.com" className="text-[hsl(var(--phenix-gold))] hover:underline">
                      claims@phenix.com
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default SummaryModal;

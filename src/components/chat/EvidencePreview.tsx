
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileImage, FileText, Trash2, Download, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface AuditResultItem {
  type?: string;
  requirement: string;
  status: 'accepted' | 'rejected';
  comments?: string;
  missing?: string[];
}

interface Evidence {
  id: string;
  type: 'image' | 'document';
  name: string;
  url: string;
  uploadedAt: Date;
  auditStatus?: 'pending' | 'approved' | 'rejected' | 'manual_review' | 'error';
  auditResult?: AuditResultItem[];
}

interface EvidencePreviewProps {
  evidence: Evidence[];
  itemCount: number;
}

const AuditResultDetails = ({ results }: { results: AuditResultItem[] }) => {
  if (!results || results.length === 0) return null;
  
  return (
    <div className="mt-2 space-y-2">
      {results.map((item, idx) => (
        <div 
          key={idx}
          className={`text-xs p-2 rounded border ${
            item.status === 'accepted' 
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="font-semibold flex items-center gap-1">
            {item.status === 'accepted' ? '✓' : '✗'} {item.requirement}
          </div>
          {item.comments && (
            <div className="mt-1 text-[11px] opacity-80">
              {item.comments}
            </div>
          )}
          {item.missing && item.missing.length > 0 && (
            <div className="mt-1 text-[11px] opacity-80">
              Missing: {item.missing.join(', ')}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const AuditStatusBadge = ({ status }: { status?: string }) => {
  if (!status || status === 'pending') {
    return (
      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
        <Clock className="w-3 h-3 mr-1" />
        Verifying
      </Badge>
    );
  }
  
  if (status === 'approved') {
    return (
      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
        <CheckCircle className="w-3 h-3 mr-1" />
        Verified
      </Badge>
    );
  }
  
  if (status === 'rejected') {
    return (
      <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
        <XCircle className="w-3 h-3 mr-1" />
        Rejected
      </Badge>
    );
  }
  
  if (status === 'manual_review') {
    return (
      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
        <AlertCircle className="w-3 h-3 mr-1" />
        Needs Review
      </Badge>
    );
  }
  
  if (status === 'error') {
    return (
      <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
        <AlertCircle className="w-3 h-3 mr-1" />
        Error
      </Badge>
    );
  }
  
  return null;
};

const EvidencePreview = ({ evidence, itemCount }: EvidencePreviewProps) => {
  const handleDelete = (id: string) => {
    // Delete functionality would be implemented here
    console.log('Delete evidence:', id);
  };

  const handleDownload = (evidence: Evidence) => {
    // Download functionality would be implemented here
    console.log('Download evidence:', evidence.name);
  };
  
  // Count evidence by audit status
  const approvedCount = evidence.filter(e => e.auditStatus === 'approved').length;
  const pendingCount = evidence.filter(e => !e.auditStatus || e.auditStatus === 'pending').length;
  const rejectedCount = evidence.filter(e => e.auditStatus === 'rejected').length;

  return (
    <div className="h-full flex flex-col">
      <div className="p-6 border-b border-[hsl(var(--phenix-sage))]">
        <h2 className="text-xl font-bold text-[hsl(var(--phenix-charcoal))] mb-2">Evidence Collection</h2>
        <p className="text-[hsl(var(--phenix-charcoal-light))]">
          {evidence.length} files uploaded for {itemCount} item{itemCount !== 1 ? 's' : ''}
        </p>
        
        {evidence.length > 0 && (
          <div className="flex gap-2 mt-3 flex-wrap">
            {approvedCount > 0 && (
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                {approvedCount} verified
              </Badge>
            )}
            {pendingCount > 0 && (
              <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                {pendingCount} verifying
              </Badge>
            )}
            {rejectedCount > 0 && (
              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                {rejectedCount} rejected
              </Badge>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {evidence.length === 0 ? (
          <div className="text-center py-12">
            <FileImage className="w-16 h-16 text-[hsl(var(--phenix-charcoal-light))] mx-auto mb-4" />
            <h3 className="text-lg font-medium text-[hsl(var(--phenix-charcoal))] mb-2">No evidence yet</h3>
            <p className="text-[hsl(var(--phenix-charcoal-light))] text-sm">
              Upload photos, receipts, or documents to support your claim
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {evidence.map((item) => (
              <Card key={item.id} className="bg-white/80 border border-[hsl(var(--phenix-sage))]">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-[hsl(var(--phenix-accent))] rounded-lg flex items-center justify-center">
                      {item.type === 'image' ? (
                        <FileImage className="w-5 h-5 text-[hsl(var(--phenix-charcoal))]" />
                      ) : (
                        <FileText className="w-5 h-5 text-[hsl(var(--phenix-charcoal))]" />
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-[hsl(var(--phenix-charcoal))] truncate">
                          {item.name}
                        </h4>
                        <AuditStatusBadge status={item.auditStatus} />
                      </div>
                      <p className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                        {item.uploadedAt.toLocaleDateString()}
                      </p>
                      
                      {item.type === 'image' && (
                        <div className="mt-2">
                          <img 
                            src={item.url} 
                            alt={item.name}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                        </div>
                      )}
                      
                      {/* Show detailed audit results */}
                      {item.auditResult && Array.isArray(item.auditResult) && item.auditResult.length > 0 && (
                        <AuditResultDetails results={item.auditResult} />
                      )}
                      
                      {/* Show manual review message */}
                      {item.auditStatus === 'manual_review' && (!item.auditResult || !Array.isArray(item.auditResult) || item.auditResult.length === 0) && (
                        <div className="mt-2 text-xs text-blue-600 bg-blue-50 p-2 rounded">
                          This file requires manual review by our team
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownload(item)}
                        className="h-8 w-8 p-0 text-[hsl(var(--phenix-charcoal-light))] hover:text-[hsl(var(--phenix-charcoal))]"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Progress Summary */}
      <div className="p-6 border-t border-[hsl(var(--phenix-sage))] bg-white/50">
        <h3 className="font-medium text-[hsl(var(--phenix-charcoal))] mb-3">Claim Progress</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[hsl(var(--phenix-charcoal-light))]">Evidence collected</span>
            <span className="font-medium text-[hsl(var(--phenix-charcoal))]">{evidence.length} files</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[hsl(var(--phenix-charcoal-light))]">Verified evidence</span>
            <span className="font-medium text-green-600">{approvedCount} files</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[hsl(var(--phenix-charcoal-light))]">Items documented</span>
            <span className="font-medium text-[hsl(var(--phenix-charcoal))]">{Math.min(itemCount, evidence.length)} of {itemCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EvidencePreview;

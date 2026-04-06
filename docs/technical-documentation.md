# Phenix Insurance Claims System - Technical Documentation

## 1. System Overview

**Phenix** is an AI-driven jewelry insurance claims processing platform that simplifies the claims process through an intelligent conversational agent (Sophie), providing customers with a natural conversational experience while offering administrators real-time monitoring and intervention capabilities.

### Core Features
- **AI Conversational Agent**: Sophie, powered by ElevenLabs Voice AI, supports both voice and text interactions
- **Real-time Evidence Validation**: Automated document review and verification workflow
- **Admin Monitoring System**: Olivia backend for real-time viewing and intervention of ongoing conversations
- **End-to-End Process**: Complete closed-loop from customer submission to claims processing
- **Multi-tenant Support**: Customizable branding for different insurance companies

---

## 2. Technical Architecture

### Technology Stack
- **Frontend Framework**: React 18.3.1 + TypeScript + Vite
- **UI Component Library**: shadcn/ui (based on Radix UI)
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **State Management**: React Hooks + TanStack Query
- **Backend Services**: Supabase (PostgreSQL + Edge Functions + Realtime + Storage)
- **AI Integration**: ElevenLabs Conversational AI (@elevenlabs/react ^0.5.0)
- **Real-time Communication**: Supabase Realtime (WebSocket)

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Application                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Landing Page │  │  Chat UI     │  │  Evidence    │      │
│  │ (Engagement) │─→│ (PhenixChat) │←→│  Upload      │      │
│  └──────────────┘  └──────┬───────┘  └──────────────┘      │
└─────────────────────────────┼──────────────────────────────┘
                              │ WebSocket + HTTPS
┌─────────────────────────────┼──────────────────────────────┐
│                   Supabase Backend Services                   │
│  ┌──────────────┐  ┌──────┴───────┐  ┌──────────────┐      │
│  │   Database   │←→│   Realtime   │←→│ Edge Funcs   │      │
│  │  PostgreSQL  │  │  (WebSocket) │  │ (Deno)       │      │
│  └──────────────┘  └──────────────┘  └──────┬───────┘      │
│  ┌──────────────┐  ┌──────────────┐         │              │
│  │   Storage    │  │     Auth     │         │              │
│  │  (GCS/S3)    │  │   (JWT)      │         │              │
│  └──────────────┘  └──────────────┘         │              │
└──────────────────────────────────────────────┼──────────────┘
                                               │ HTTPS
┌──────────────────────────────────────────────┼──────────────┐
│                    External Services          │              │
│  ┌──────────────┐         ┌──────────────────┴───────────┐  │
│  │  ElevenLabs  │←────────│   Google Cloud Storage       │  │
│  │  Voice AI    │         │   (Evidence File Storage)    │  │
│  └──────────────┘         └──────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↑
┌─────────────────────────────┼──────────────────────────────┐
│                   Admin Backend (Olivia)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Inbox      │  │    Claims    │  │     Live     │      │
│  │  (Dashboard) │  │   (List)     │  │  (Monitor)   │      │
│  └──────────────┘  └──────────────┘  └──────┬───────┘      │
│                                              │              │
│                    Admin Guidance ───────────┘              │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Core Modules

### 3.1 Client Flow (PhenixEngagement → PhenixChatNew)

**Entry Page**: `src/pages/PhenixEngagement.tsx`
- Display brand value proposition
- Personalized welcome (customer name, claim number)
- Guide users into the conversation flow

**Core Conversation Interface**: `src/pages/PhenixChatNew.tsx` (2706 lines)

Key Functional Modules:

1. **Conversation Management**
   - ElevenLabs `useConversation` hook integration
   - Support for both voice and text interaction modes
   - Session persistence to Supabase `conversations` and `conversation_messages` tables
   - Real-time message synchronization (Realtime INSERT listener)

2. **Evidence Collection and Validation**
   - File upload to Google Cloud Storage (via Edge Function)
   - Real-time audit status updates: `pending` → `approved`/`rejected`/`manual_review`
   - Audit results pushed to client via Supabase Realtime
   - Automatically send validation result context messages to AI agent

3. **Status Polling Mechanism**
   - Poll for `pending` status evidence every 2 seconds
   - Prevent duplicate sending (deduplication via `sessionStorage`)
   - Support offline queuing (when conversation is not connected)

4. **Admin Intervention**
   - Listen to `admin-guidance-${elevenLabsConversationId}` Realtime channel
   - Receive admin guidance and forward to AI agent (`sendContextualUpdate`)

**Key Code Flow**:

```typescript
// Send context update after evidence audit completion
if (prevStatus === 'pending' && newStatus !== 'pending') {
  const detailedMessage = buildAuditContextMessage(fileName, newStatus, auditItems);
  
  if (conversationRef.current?.status === 'connected') {
    conversationRef.current.sendContextualUpdate(detailedMessage);
  } else {
    // Queue for connection
    sessionStorage.setItem(`pending_audit_${id}`, detailedMessage);
  }
}
```

### 3.2 Admin Backend (Olivia)

**Main Entry**: `src/pages/Olivia.tsx`
- Role-based access control (checks `profiles.role = 'admin'`)
- Sidebar navigation: Inbox / Claims / Live / Analytics

**Core Modules**:

1. **Inbox** (`src/components/admin/sections/Inbox.tsx`)
   - Statistics panel: active conversations count, total evidence, today's new items
   - Recent intake list
   - One-click demo flow generation (`Start Demo` button)

2. **Claims** (`src/components/admin/sections/Claims.tsx`)
   - Claims case list view
   - Status filtering (pending / approved / rejected)
   - Navigate to Live real-time monitoring

3. **Live** (`src/components/admin/sections/Live.tsx`)
   - View all `status = 'active'` conversations
   - Real-time message stream display
   - **Admin Guidance** functionality:
     - Send guidance messages via Supabase Realtime broadcast
     - Uses `admin-guidance-${elevenLabsConversationId}` channel
     - Client forwards to AI via `sendContextualUpdate`

**Admin Guidance Key Code**:

```typescript
// Live.tsx - Send admin guidance
const channel = supabase.channel(`admin-guidance-${elevenLabsId}`);
await channel.subscribe();
await channel.send({
  type: 'broadcast',
  event: 'admin-guidance',
  payload: { message: adminMessage, timestamp: Date.now() }
});

// PhenixChatNew.tsx - Receive and forward
useEffect(() => {
  const channel = supabase.channel(`admin-guidance-${conversationId}`);
  channel.on('broadcast', { event: 'admin-guidance' }, (payload) => {
    conversationRef.current?.sendContextualUpdate(
      `[ADMIN_GUIDANCE] ${payload.message}`
    );
  });
}, [conversationId]);
```

4. **Analytics** (`src/components/admin/sections/Analytics.tsx`)
   - Statistical charts and trend analysis (Demo version)

---

## 4. Database Design

### Core Table Structure

**1. claims** - Claims Cases
```sql
- id (bigint, PK)
- claim_id (text) - Business identifier (e.g., PHX-2024-001)
- claimant_name (text)
- claimant_email (text)
- insurer_name (text) - Insurance company
- policy_number (text)
- status (text) - pending/approved/rejected
- summary (text)
- is_demo (boolean) - Whether it's demo data
- created_at, updated_at
```

**2. conversations** - Conversation Sessions
```sql
- id (bigint, PK)
- claim_id (text, FK → claims.claim_id)
- elevenlabs_conversation_id (text) - ElevenLabs session ID
- user_name (text)
- device_id (text)
- status (text) - active/completed
- started_at, ended_at
```

**3. conversation_messages** - Conversation Messages
```sql
- id (bigint, PK)
- conversation_id (bigint, FK → conversations.id)
- message_type (text) - user/assistant/system
- content (text)
- created_at
```

**4. evidence** - Evidence Files
```sql
- id (bigint, PK)
- claim_id (text, FK → claims.claim_id)
- evidence_type (text) - photo/document/video
- file_path (text)
- gcs_url (text) - Google Cloud Storage URL
- audit_status (text) - pending/approved/rejected/manual_review
- audit_result (jsonb) - Detailed audit results
- signed_url (text) - Temporary access URL
- signed_url_expires_at (timestamp)
- created_at
```

**5. demo_links** - Demo Links
```sql
- id (bigint, PK)
- claim_id (text, FK)
- token (text, unique) - Access token
- expires_at (timestamp)
- created_at
```

**6. profiles** - User Profiles
```sql
- id (uuid, PK, FK → auth.users)
- email (text)
- full_name (text)
- role (text) - admin/user
```

**7. valuations** - Valuation Records
```sql
- id (bigint, PK)
- claim_id (text, FK)
- estimated_value (numeric)
- status (text)
```

**8. appointments** - Appointments
```sql
- id (bigint, PK)
- claim_id (text, FK)
- appointment_time (timestamp)
- status (text)
```

### Database Functions

- `handle_new_user()` - Automatically create profile record
- `is_admin()` - Check if user is an administrator
- `is_valid_demo_token()` - Validate demo token
- `validate_demo_access()` - Validate demo access permission

---

## 5. Edge Functions

**Deployment Location**: `supabase/functions/`

1. **eleven_get_conversation**
   - Retrieve ElevenLabs conversation details
   - Requires `ELEVENLABS_API_KEY` secret

2. **eleven_get_signed_url**
   - Generate signed URL for ElevenLabs session
   - Used for secure client connections

3. **eleven_test_connection**
   - Test ElevenLabs API connection status

4. **upload-to-gcs**
   - Upload files to Google Cloud Storage
   - Trigger automatic audit workflow
   - Requires `GCS_BUCKET_NAME`, `CLOUD_RUN_FUNCTION_URL` secrets

**Configuration File**: `supabase/config.toml`
```toml
[functions.upload-to-gcs]
verify_jwt = true
```

---

## 6. Real-time Communication Architecture

### Supabase Realtime Channel Design

1. **Evidence Update Channel**: `claim-evidence-${claimId}`
   - Events: INSERT, UPDATE on `evidence` table
   - Purpose: Real-time push of evidence audit status changes

2. **Message Sync Channel**: `conversation-messages-${conversationId}`
   - Events: INSERT on `conversation_messages` table
   - Purpose: Synchronize conversation messages to all clients

3. **Admin Guidance Channel**: `admin-guidance-${elevenLabsConversationId}`
   - Events: broadcast (custom event)
   - Purpose: Admins send real-time guidance to AI agent

### Realtime Listener Setup

```typescript
// Evidence update listener
const evidenceChannel = supabase
  .channel(`claim-evidence-${claimId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'evidence',
    filter: `claim_id=eq.${claimId}`
  }, (payload) => {
    // Handle evidence status changes
  })
  .subscribe();

// Admin guidance listener
const adminChannel = supabase
  .channel(`admin-guidance-${elevenLabsId}`)
  .on('broadcast', { event: 'admin-guidance' }, (payload) => {
    conversationRef.current?.sendContextualUpdate(payload.message);
  })
  .subscribe();
```

---

## 7. AI Agent Integration

### ElevenLabs Conversational AI Configuration

**Initialization**:
```typescript
const conversation = useConversation({
  clientTools: {
    // Client tool definitions (if needed)
  },
  overrides: {
    agent: {
      prompt: { prompt: "You are Sophie, a helpful jewelry claims assistant..." },
      firstMessage: "Hi! I'm Sophie...",
      language: "en"
    }
  },
  onConnect: () => console.log('Connected'),
  onDisconnect: () => console.log('Disconnected'),
  onMessage: (message) => handleIncomingMessage(message)
});
```

**Start Session**:
```typescript
const conversationId = await conversation.startSession({
  url: signedUrl // Retrieved from Edge Function
});
```

**Context Update Mechanism**:
- `sendContextualUpdate(message)`: Send background information to AI (not user-visible)
- Used for transmitting:
  - Evidence validation results
  - Admin guidance
  - System state changes

**Important Implementation Details**:
- Use `useRef` to store conversation instance, avoiding Hook dependency issues
- Message queuing mechanism: stored in `sessionStorage` when offline, sent in batch after connection
- Deduplication mechanism: use `sessionStorage` to mark sent audit results

---

## 8. Evidence Validation Process

### Complete Flow Diagram

```mermaid
sequenceDiagram
    participant Client as Client UI
    participant Supabase as Supabase DB
    participant EdgeFunc as upload-to-gcs
    participant GCS as Google Cloud Storage
    participant Validator as Validation Service
    participant Realtime as Supabase Realtime
    participant AI as ElevenLabs AI

    Client->>EdgeFunc: POST /upload-to-gcs (file)
    EdgeFunc->>GCS: Upload file
    GCS-->>EdgeFunc: Return GCS URL
    EdgeFunc->>Supabase: INSERT evidence (audit_status='pending')
    EdgeFunc-->>Client: Return upload success
    
    EdgeFunc->>Validator: Trigger async validation
    Validator->>Validator: Analyze file content
    Validator->>Supabase: UPDATE evidence (audit_status, audit_result)
    
    Supabase->>Realtime: postgres_changes event
    Realtime->>Client: Push status change
    Client->>Client: Update UI (display audit results)
    Client->>AI: sendContextualUpdate(audit result)
    AI->>Client: Adjust conversation based on results
```

### Audit Status Descriptions

- **pending**: Awaiting audit
- **approved**: Approved, all requirements satisfied
- **rejected**: Rejected, missing items or issues exist
- **manual_review**: Requires manual review

### Audit Result Format (audit_result JSONB)

```json
[
  {
    "type": "receipt",
    "requirement": "Clear purchase date visible",
    "status": "accepted"
  },
  {
    "type": "photo",
    "requirement": "Image shows damage clearly",
    "status": "rejected",
    "reason": "Image is too blurry",
    "missing": ["High-resolution photo of damage"]
  }
]
```

---

## 9. Security and Authentication

### Authentication Mechanisms
- **Administrators**: Supabase Auth + role-based access control
  - Check `profiles.role = 'admin'`
  - JWT token verification
  
- **Customers**: Demo token mechanism (no registration required)
  - `demo_links` table stores temporary access tokens
  - Verified via `validate_demo_access(claim_id, token)` function
  - Token expiration configurable (`expires_at`)

### Row Level Security (RLS)
- All tables recommended to enable RLS policies
- Administrators can access all data (`is_admin()` function)
- Customers can only access data corresponding to their claim_id (token verification)

### Secrets Management
- **ELEVENLABS_API_KEY**: ElevenLabs API key
- **GCS_BUCKET_NAME**: GCS bucket name
- **CLOUD_RUN_FUNCTION_URL**: Validation service URL
- **SUPABASE_SERVICE_ROLE_KEY**: Server-side operation key

Configure via Supabase Dashboard → Settings → Functions

---

## 10. Deployment and Configuration

### Environment Variables (.env)
```env
VITE_SUPABASE_URL=https://hyqujtbpvmjaxkiupksd.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGci...
```

### Deployment Steps

1. **Deploy to Lovable Cloud**:
   - Click "Publish" button in top right of Lovable editor
   - Automatically generates `*.lovable.app` domain

2. **Connect Custom Domain**:
   - Project → Settings → Domains → Connect Domain

3. **Configure Supabase**:
   - Ensure all Edge Functions are deployed
   - Configure required Secrets
   - Verify RLS policies

4. **Configure ElevenLabs**:
   - Create Agent on ElevenLabs platform
   - Obtain Agent ID and API Key
   - Configure Agent prompt and first message

5. **Test Workflow**:
   - Click "Start Demo" in Olivia backend to generate test data
   - Open customer view link to complete conversation flow
   - Verify real-time sync and evidence validation functionality

---

## 11. Development Guide

### Local Development
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Access http://localhost:5173
```

### Project Structure
```
src/
├── App.tsx                    # Route configuration
├── pages/
│   ├── Index.tsx             # Home page (redirects to PhenixEngagement)
│   ├── PhenixEngagement.tsx  # Customer entry page
│   ├── PhenixChatNew.tsx     # Core conversation interface (2706 lines)
│   ├── Olivia.tsx            # Admin backend entry
│   └── Auth.tsx              # Admin login
├── components/
│   ├── admin/
│   │   ├── AppSidebar.tsx    # Backend sidebar
│   │   └── sections/
│   │       ├── Inbox.tsx     # Inbox view
│   │       ├── Claims.tsx    # Claims list
│   │       ├── Live.tsx      # Real-time monitoring
│   │       └── Analytics.tsx # Analytics dashboard
│   ├── chat/
│   │   ├── ChatHeader.tsx
│   │   ├── ChatMessages.tsx
│   │   ├── ChatInput.tsx
│   │   ├── VoiceInterface.tsx
│   │   └── phases/
│   │       ├── ReplacementPhase.tsx  # Replacement selection phase
│   │       ├── ComparisonView.tsx
│   │       └── ProductGallery.tsx
│   └── ui/                   # shadcn/ui components
├── hooks/
│   ├── use-chat-persistence.ts  # Session persistence
│   └── use-toast.ts
├── integrations/
│   └── supabase/
│       ├── client.ts         # Supabase client
│       └── types.ts          # Database type definitions
└── lib/
    └── utils.ts

supabase/
├── config.toml               # Supabase configuration
├── functions/                # Edge Functions
│   ├── eleven_get_conversation/
│   ├── eleven_get_signed_url/
│   ├── eleven_test_connection/
│   └── upload-to-gcs/
└── migrations/               # Database migration scripts
```

### Key Component Descriptions

**PhenixChatNew.tsx** (Core conversation component):
- 2706 lines of code, contains complete conversation flow
- Main Hooks:
  - `useConversation()`: ElevenLabs AI integration
  - `useChatPersistence()`: Session state persistence
  - Multiple `useEffect()`: Handle Realtime listening and polling
- Main State:
  - `evidence`: Evidence file list
  - `messages`: Conversation message history
  - `conversation`: ElevenLabs session instance
  - `conversationRef`: Ref to solve Hook dependency issues

**Live.tsx** (Admin real-time monitoring):
- 421 lines of code
- Features:
  - Display all active conversations
  - Real-time message stream
  - Admin Guidance sending
- Key Functions:
  - `loadOngoingConversations()`: Load active session list
  - `sendAdminGuidance()`: Send guidance via Realtime broadcast

### Common Development Scenarios

**Adding New Evidence Type**:
1. Update `evidence_type` constraint (database migration)
2. Add handling logic in `handleUpload` function in `PhenixChatNew.tsx`
3. Update `EvidencePreview.tsx` component to support new type preview

**Modifying AI Prompt**:
1. Edit Agent configuration on ElevenLabs platform
2. Or modify in `overrides.agent.prompt` of `useConversation`

**Adding New Admin View**:
1. Create new component in `src/components/admin/sections/`
2. Add routing logic in `Olivia.tsx`
3. Add navigation item in `AppSidebar.tsx`

---

## 12. Troubleshooting

### Common Issues

**1. Evidence Status Not Updating After Upload**
- Check Supabase Realtime connection status (console logs)
- Verify `claim_id` match
- Check if polling mechanism is running normally (every 2 seconds)
- View `sessionStorage` for queued messages

**2. Admin Guidance Not Received**
- Confirm `elevenlabs_conversation_id` is correctly saved to database
- Check channel name spelling: `admin-guidance-${elevenLabsId}`
- Verify client has subscribed to the channel (view console logs)
- Ensure `conversationRef.current.sendContextualUpdate` method exists

**3. ElevenLabs Cannot Connect**
- Check if `ELEVENLABS_API_KEY` Secret is configured
- Verify Edge Function `eleven_get_signed_url` is working properly
- View browser console for WebSocket connection errors
- Check if microphone permission is granted

**4. Admin Cannot Login to Olivia**
- Confirm user `profiles.role` is `'admin'`
- Check if `is_admin()` function is correct
- Verify JWT token is valid (clear browser cache)

### Debugging Tools

**Console Log Keywords**:
- `[LiveSection]`: Admin backend operations
- `[Admin Guidance]`: Admin guidance related
- `[AUDIT_RESULT]`: Evidence audit results
- `[ElevenLabs]`: AI conversation integration

**Database Query Examples**:
```sql
-- View active conversations
SELECT * FROM conversations WHERE status = 'active';

-- View pending evidence
SELECT * FROM evidence WHERE audit_status = 'pending';

-- View recent messages
SELECT * FROM conversation_messages 
ORDER BY created_at DESC LIMIT 50;
```

**Realtime Channel Debugging**:
```typescript
const channel = supabase.channel('test-channel');
channel.on('broadcast', { event: 'test' }, (payload) => {
  console.log('Received:', payload);
});
await channel.subscribe((status) => {
  console.log('Channel status:', status);
});
```

---

## 13. Performance Optimization Suggestions

1. **Pagination**: Claims and Evidence lists should implement pagination (currently loads all)
2. **Message Caching**: Use TanStack Query to cache conversation history
3. **Image Compression**: Compress image files on client before upload
4. **CDN Acceleration**: Enable CDN for GCS files
5. **Lazy Loading**: Use React.lazy for non-critical components

---

## 14. Extension Roadmap

### Short-term Optimization
- [ ] Add batch evidence upload functionality
- [ ] Implement rich text editor (customer notes)
- [ ] Support video evidence thumbnail generation
- [ ] Add case search and filtering functionality
- [ ] Implement notification system (Email/SMS)

### Mid-term Features
- [ ] Integrate third-party valuation API
- [ ] Automated claims approval workflow
- [ ] Multi-language support (i18n)
- [ ] Mobile App (React Native)
- [ ] Report export (PDF/Excel)

### Long-term Planning
- [ ] Blockchain evidence integration
- [ ] AI-driven fraud detection
- [ ] Predictive analytics (claims trends)
- [ ] Third-party insurance company API integration
- [ ] White-label solution (multi-tenant SaaS)

---

## 15. Team Collaboration

### Git Workflow
- Main branch: `main` (production environment)
- Development branch: `develop` (testing environment)
- Feature branches: `feature/*`
- Hotfix branches: `hotfix/*`

### Code Review Checklist
- [ ] Complete TypeScript type definitions
- [ ] Components include PropTypes or TypeScript interfaces
- [ ] Sensitive information uses environment variables
- [ ] Realtime subscriptions properly cleaned up (cleanup function)
- [ ] Error handling and user feedback
- [ ] Mobile responsive adaptation

---

## 16. Reference Resources

### Official Documentation
- [Supabase Docs](https://supabase.com/docs)
- [ElevenLabs API](https://elevenlabs.io/docs)
- [React Router](https://reactrouter.com)
- [shadcn/ui](https://ui.shadcn.com)

### Project Links
- Lovable Project: https://lovable.dev/projects/c813c210-7e7b-405b-89dc-94472c094698
- Supabase Project: https://supabase.com/dashboard/project/hyqujtbpvmjaxkiupksd

### Contact Information
- Technical Support: support@phenix.com
- Development Team: dev@phenix.com

---

**Document Version**: 1.0  
**Last Updated**: 2025-01-15  
**Maintained by**: Phenix Development Team

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ClaimAccessModal } from "@/components/ClaimAccessModal";
import PhenixEngagement from "./PhenixEngagement";
import { clearClaimAccessData, clearClaimData, clearClaimDetails, clearConversation, getClaimId, getValidatedFirstName } from "@/utils/storage";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [isValidated, setIsValidated] = useState(false);

  useEffect(() => {
    // Always clear previous session data and show validation modal on root page load
    // This ensures a fresh start every time the user navigates to the home page
    console.log("[Index] Clearing all previous session data on page load...");
    clearClaimAccessData();
    clearClaimData();
    clearClaimDetails();
    clearConversation();
    
    // Always show validation modal on root page
    console.log("[Index] Showing validation modal");
    setShowValidationModal(true);
    setIsValidated(false);

    checkAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        checkAuth();
      } else if (event === "SIGNED_OUT") {
        setIsAuthenticated(false);
        setIsAdmin(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkAuth = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      setIsAuthenticated(true);

      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();

      setIsAdmin(profile?.role === "admin");
    } else {
      setIsAuthenticated(false);
      setIsAdmin(false);
    }
  };

  const handleValidationComplete = () => {
    console.log("[Index] Validation completed, showing Let's chat button");
    setShowValidationModal(false);
    setIsValidated(true);
  };

  const handleStartChat = () => {
    // Get validated claim data from localStorage and redirect to chat
    const claimId = getClaimId();
    const firstName = getValidatedFirstName();
    
    if (claimId && firstName) {
      const chatUrl = `/chat-new?claimId=${encodeURIComponent(claimId)}&fname=${encodeURIComponent(firstName)}`;
      console.log("[Index] Redirecting to:", chatUrl);
      navigate(chatUrl);
    } else {
      // Fallback - try URL params
      const claimIdParam = searchParams.get("claimId");
      const fnameParam = searchParams.get("fname") || searchParams.get("name");
      if (claimIdParam && fnameParam) {
        navigate(`/chat-new?claimId=${encodeURIComponent(claimIdParam)}&fname=${encodeURIComponent(fnameParam)}`);
      } else {
        console.error("[Index] No claim data found");
      }
    }
  };

  return (
    <>
      <ClaimAccessModal open={showValidationModal} onValidationComplete={handleValidationComplete} />
      <PhenixEngagement />
      
      {/* Floating "Let's chat" button after validation */}
      {isValidated && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Button 
            onClick={handleStartChat}
            size="lg"
            className="rounded-full px-8 py-6 text-lg font-semibold shadow-lg hover:shadow-xl transition-all gap-2"
          >
            <MessageCircle className="h-5 w-5" />
            Let's Chat
          </Button>
        </div>
      )}
    </>
  );
};

export default Index;

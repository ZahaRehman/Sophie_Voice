-- Create a demo link for PHX-2024-001
INSERT INTO demo_links (claim_id, email, token, expires_at, notes)
VALUES (
  'PHX-2024-001',
  'demo@phenix.ai',
  'phenix-demo-token-2025',
  now() + interval '90 days',
  'Demo token for testing evidence collection'
)
ON CONFLICT DO NOTHING;
-- Disable foreign key checks temporarily by dropping the constraint
ALTER TABLE evidence DROP CONSTRAINT IF EXISTS evidence_claim_id_fkey;

-- Update all tables to use PHX format
UPDATE claims SET claim_id = CASE 
  WHEN id = 1 THEN 'PHX-2024-001'
  WHEN id = 2 THEN 'PHX-2024-002'
  ELSE 'PHX-2024-' || LPAD(id::text, 3, '0')
END
WHERE claim_id LIKE 'CLAIM-%';

UPDATE evidence SET claim_id = CASE 
  WHEN claim_id = 'CLAIM-000001' THEN 'PHX-2024-001'
  WHEN claim_id = 'CLAIM-000002' THEN 'PHX-2024-002'
  ELSE claim_id
END
WHERE claim_id LIKE 'CLAIM-%';

UPDATE conversations SET claim_id = CASE 
  WHEN claim_id = 'CLAIM-000001' THEN 'PHX-2024-001'
  WHEN claim_id = 'CLAIM-000002' THEN 'PHX-2024-002'
  ELSE claim_id
END
WHERE claim_id LIKE 'CLAIM-%';

UPDATE demo_links SET claim_id = CASE 
  WHEN claim_id = 'CLAIM-000001' THEN 'PHX-2024-001'
  WHEN claim_id = 'CLAIM-000002' THEN 'PHX-2024-002'
  ELSE claim_id
END
WHERE claim_id LIKE 'CLAIM-%';

UPDATE appointments SET claim_id = CASE 
  WHEN claim_id = 'CLAIM-000001' THEN 'PHX-2024-001'
  WHEN claim_id = 'CLAIM-000002' THEN 'PHX-2024-002'
  ELSE claim_id
END
WHERE claim_id LIKE 'CLAIM-%';

UPDATE valuations SET claim_id = CASE 
  WHEN claim_id = 'CLAIM-000001' THEN 'PHX-2024-001'
  WHEN claim_id = 'CLAIM-000002' THEN 'PHX-2024-002'
  ELSE claim_id
END
WHERE claim_id LIKE 'CLAIM-%';

-- Recreate the foreign key constraint
ALTER TABLE evidence ADD CONSTRAINT evidence_claim_id_fkey 
  FOREIGN KEY (claim_id) REFERENCES claims(claim_id) ON DELETE CASCADE;
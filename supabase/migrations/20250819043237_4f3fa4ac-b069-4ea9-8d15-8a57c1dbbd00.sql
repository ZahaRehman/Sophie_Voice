-- Update existing claims to use PHX format instead of CLAIM format
UPDATE claims SET claim_id = CASE 
  WHEN id = 1 THEN 'PHX-2024-001'
  WHEN id = 2 THEN 'PHX-2024-002'
  ELSE 'PHX-2024-' || LPAD(id::text, 3, '0')
END
WHERE claim_id LIKE 'CLAIM-%';

-- Update evidence records to match the new claim_id format
UPDATE evidence SET claim_id = CASE 
  WHEN claim_id = 'CLAIM-000001' THEN 'PHX-2024-001'
  WHEN claim_id = 'CLAIM-000002' THEN 'PHX-2024-002'
  ELSE claim_id
END
WHERE claim_id LIKE 'CLAIM-%';

-- Update other tables that might have the old format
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
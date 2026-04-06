-- Step 1: Add a text claim_id column to claims table
ALTER TABLE claims ADD COLUMN claim_id text UNIQUE;

-- Step 2: Update existing claims with string-based claim IDs based on their current IDs
UPDATE claims SET claim_id = 'CLAIM-' || LPAD(id::text, 6, '0') WHERE claim_id IS NULL;

-- Step 3: Drop the foreign key constraint on evidence table
ALTER TABLE evidence DROP CONSTRAINT IF EXISTS evidence_claim_id_fkey;

-- Step 4: Change evidence claim_id from bigint to text
ALTER TABLE evidence ALTER COLUMN claim_id TYPE text USING claim_id::text;

-- Step 5: Update evidence records to use the new claim_id format where possible
UPDATE evidence SET claim_id = (
  SELECT claims.claim_id 
  FROM claims 
  WHERE claims.id = evidence.claim_id::bigint
) WHERE claim_id IS NOT NULL AND claim_id ~ '^[0-9]+$';

-- Step 6: Create new foreign key constraint referencing the text claim_id
ALTER TABLE evidence ADD CONSTRAINT evidence_claim_id_fkey 
  FOREIGN KEY (claim_id) REFERENCES claims(claim_id) ON DELETE CASCADE;
-- Change evidence table claim_id from bigint to text to match other tables
ALTER TABLE evidence ALTER COLUMN claim_id TYPE text USING claim_id::text;
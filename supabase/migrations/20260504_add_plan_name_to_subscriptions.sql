-- Add plan_name column to subscriptions table for feature access control
-- This is critical for the feature gating system to work

DO $
BEGIN
  -- Add plan_name column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' 
    AND column_name = 'plan_name'
  ) THEN
    ALTER TABLE subscriptions 
    ADD COLUMN plan_name TEXT;
    
    RAISE NOTICE 'Added plan_name column to subscriptions table';
  ELSE
    RAISE NOTICE 'plan_name column already exists';
  END IF;
END $;

-- Create index for faster queries on plan_name
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_name 
ON subscriptions(plan_name);

-- Update existing active subscriptions with a default plan
-- This ensures existing users have access to features
UPDATE subscriptions 
SET plan_name = 'Basic' 
WHERE plan_name IS NULL 
  AND status = 'active';

-- Add comment to document the column
COMMENT ON COLUMN subscriptions.plan_name IS 'Subscription plan name: Basic, Premium, or Enterprise. Used for feature access control.';

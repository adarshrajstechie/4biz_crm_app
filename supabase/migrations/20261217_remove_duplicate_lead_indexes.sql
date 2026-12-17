-- Remove duplicate indexes introduced by overlapping lead-workflow migrations.
-- Keep idx_leads_assigned_marketing and idx_leads_assigned_sales.
DROP INDEX IF EXISTS public.idx_leads_marketing_assignment;
DROP INDEX IF EXISTS public.idx_leads_sales_assignment;

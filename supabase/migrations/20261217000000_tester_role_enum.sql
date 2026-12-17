-- Migration: 20261217000000_tester_role_enum.sql
-- Description: Cargo "Testador". Fica sozinho porque o Postgres não aceita usar um valor de enum
-- na mesma transação em que ele foi criado; 20261217000100_tester_mode.sql já o usa.

ALTER TYPE public.platform_role ADD VALUE IF NOT EXISTS 'tester';

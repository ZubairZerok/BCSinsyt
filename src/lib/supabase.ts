import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://zidlcieksbvrtbjskjgr.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InppZGxjaWVrc2J2cnRianNramdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY2NDc3NTcsImV4cCI6MjEwMjIyMzc1N30.ZZudfkbP9ruWzvz-CczAyNU6DwfnfnQhJRARYIxYP8E';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

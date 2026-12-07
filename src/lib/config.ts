export const CONFIG = {
  supabaseUrl:
    import.meta.env.VITE_SUPABASE_URL || 'https://zidlcieksbvrtbjskjgr.supabase.co',
  supabaseAnonKey:
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InppZGxjaWVrc2J2cnRianNramdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY2NDc3NTcsImV4cCI6MjEwMjIyMzc1N30.ZZudfkbP9ruWzvz-CczAyNU6DwfnfnQhJRARYIxYP8E',
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || '',
};

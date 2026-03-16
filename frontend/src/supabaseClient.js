import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ixuqfaocbdvdjkrqgiqj.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4dXFmYW9jYmR2ZGprcnFnaXFqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM2NjI5NTYsImV4cCI6MjA4OTIzODk1Nn0.TnkLf8w73gs66eDswa8sKLpJ11RjaE24ec9uVgaEPjk';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

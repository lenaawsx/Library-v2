
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !publishableKey) {
  throw new Error('Не заданы переменные Supabase в backend/.env')
}

// Клиент для проверки пользователя
export const authClient = createClient(
  supabaseUrl!,
  publishableKey!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  },
)

// Создание отдельного клиента для каждого пользователя
export function createUserClient(token: string) {
  return createClient(supabaseUrl!, publishableKey!, {
    accessToken: async () => token,
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  })
}

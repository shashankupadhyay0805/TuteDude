import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { z } from 'zod'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../../.env') })

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().optional(),
  MONGO_URI: z.string().optional(),

  WORLD_WIDTH: z.coerce.number().int().positive().default(4000),
  WORLD_HEIGHT: z.coerce.number().int().positive().default(2400),
  PROXIMITY_RADIUS: z.coerce.number().int().positive().default(180),
  TICK_RATE_HZ: z.coerce.number().int().positive().max(60).default(20),
})

const parsed = EnvSchema.parse(process.env)
export const env = {
  ...parsed,
  MONGODB_URI: parsed.MONGODB_URI ?? parsed.MONGO_URI,
}


import http from 'http'
import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import { connectMongo } from './db/connect.js'
import { createSocketServer } from './realtime/socketServer.js'

async function main() {
  const app = express()
  app.disable('x-powered-by')

  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    })
  )
  app.use(express.json({ limit: '64kb' }))

  app.get('/health', (_req, res) => {
    res.json({ ok: true })
  })

  const server = http.createServer(app)
  createSocketServer(server)

  const mongo = await connectMongo({ mongoUri: env.MONGODB_URI }).catch(() => ({
    connected: false,
  }))

  server.listen(env.PORT, () => {
    console.log(
      JSON.stringify({
        msg: 'server_listening',
        port: env.PORT,
        mongoConnected: mongo.connected,
      })
    )
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})


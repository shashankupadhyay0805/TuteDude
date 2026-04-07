import mongoose from 'mongoose'

export async function connectMongo({ mongoUri }) {
  if (!mongoUri) return { connected: false }

  mongoose.set('strictQuery', true)
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
  return { connected: true }
}


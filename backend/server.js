import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import connectDB from './configs/db.js'
import authRouter from './routes/authRoutes.js'
import taskRouter from './routes/taskRoute.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const frontendDistPath = path.resolve(__dirname, "../frontend/dist")

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(express.static(frontendDistPath))
connectDB()
// Basic route
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendDistPath, "index.html"))
})

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date() });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/tasks", taskRouter);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})


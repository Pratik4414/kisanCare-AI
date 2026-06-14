import express from "express"
import cors from "cors"
import dotenv from "dotenv"

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

// 🧠 conversation memory
let conversationHistory = []

app.get("/", (req, res) => {
  res.send("KisanCare Gemini AI Server running 🚀")
})

app.post("/chat", async (req, res) => {
  const { message } = req.body

  try {
    // push user message into history
    conversationHistory.push({
      role: "user",
      parts: [{ text: message }]
    })

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `
                      You are KisanCare AI, an agriculture expert assistant.

                      Rules:
                      • Answer ONLY agriculture and farming related questions
                      • If unrelated question, politely say you only help farmers
                      • Reply in the SAME language as the user (English, Hindi, or Marathi)

                      Response format:
                      1️⃣ Problem / Cause
                      2️⃣ Solution
                      3️⃣ Prevention Tips

                      Conversation history: ${JSON.stringify(conversationHistory)}

                      Farmer question: ${message}
                      `
                }
              ]
            }
          ]
        })
      }
    )

    const data = await response.json()
    console.log("Gemini raw response:", data)

    let reply = "Sorry, I couldn’t generate a response."

    if (
      data.candidates &&
      data.candidates.length > 0 &&
      data.candidates[0].content?.parts?.length > 0
    ) {
      reply = data.candidates[0].content.parts[0].text
    }

    // push AI reply to memory
    conversationHistory.push({
      role: "model",
      parts: [{ text: reply }]
    })

    res.json({ reply })
  } catch (error) {
    console.error("Gemini error:", error)
    res.status(500).json({ reply: "AI server error" })
  }
})

app.listen(5000, () =>
  console.log("Gemini AI server running on http://localhost:5000")
)
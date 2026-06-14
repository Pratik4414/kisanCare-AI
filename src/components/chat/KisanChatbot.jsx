import { useState, useRef } from "react"
import "./KisanChatbot.css"

export default function KisanChatbot() {
  const [messages, setMessages] = useState([
    { text: "Hello 👋 I’m KisanCare AI. How can I help you today?", bot: true }
  ])
  const [input, setInput] = useState("")
  const [typing, setTyping] = useState(false)
  const recognitionRef = useRef(null)

  // 🔊 voice reply
  const speak = (text) => {
    const speech = new SpeechSynthesisUtterance(text)
    speech.lang = "en-IN"
    window.speechSynthesis.speak(speech)
  }

  const sendMessage = async () => {
    if (!input.trim()) return

    const userMessage = { text: input, bot: false }
    setMessages(prev => [...prev, userMessage])
    setTyping(true)

    try {
      const response = await fetch("http://localhost:5000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ message: input })
      })

      const data = await response.json()
      const replyText = data.reply || "No response from AI"

      setMessages(prev => [...prev, { text: replyText, bot: true }])

      // 🔊 speak response
      speak(replyText)
    } catch (error) {
      console.error("Frontend error:", error)
      setMessages(prev => [
        ...prev,
        { text: "⚠️ Cannot connect to AI server", bot: true }
      ])
    }

    setTyping(false)
    setInput("")
  }

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser")
      return
    }

    recognitionRef.current = new SpeechRecognition()
    recognitionRef.current.lang = "en-IN"
    recognitionRef.current.start()

    recognitionRef.current.onresult = event => {
      const transcript = event.results[0][0].transcript
      setInput(transcript)
    }
  }

  return (
    <div className="kc-chat-container">
      <div className="kc-chat-header">
        <h3>KisanCare AI Assistant</h3>
        <span className="kc-status">● Online</span>
      </div>

      <div className="kc-chat-body">
        {messages.map((msg, i) => (
          <div key={i} className={`kc-message ${msg.bot ? "bot" : "user"}`}>
            {msg.text}
          </div>
        ))}

        {typing && <div className="kc-message bot">replying...</div>}
      </div>

      <div className="kc-chat-input">
        <input
          type="text"
          placeholder="Type or speak your question..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
        />

        <button onClick={startListening}>🎤</button>
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  )
}
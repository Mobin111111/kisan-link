import { useState, useEffect, useRef } from 'react'
import { Send, Loader2, MessageSquare } from 'lucide-react'
import { fetchMessages, postMessage, type MessageDto } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import Button from './Button'

interface ChatWindowProps {
  transactionId: string
}

export default function ChatWindow({ transactionId }: ChatWindowProps) {
  console.log('ChatWindow rendered for:', transactionId);
  const { token, user } = useAuth()
  const [messages, setMessages] = useState<MessageDto[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [newMsg, setNewMsg] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const loadMessages = async () => {
    if (!token) return
    try {
      const res = await fetchMessages(token, transactionId)
      setMessages(res.messages)
    } catch (err) {
      console.error('Failed to load messages:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMessages()
    // Simple polling: refresh every 5 seconds
    const interval = setInterval(loadMessages, 5000)
    return () => clearInterval(interval)
  }, [transactionId, token])

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !newMsg.trim() || sending) return

    try {
      setSending(true)
      const res = await postMessage(token, { transactionId, content: newMsg.trim() })
      setMessages((prev) => [...prev, res.message])
      setNewMsg('')
    } catch (err) {
      console.error('Failed to send message:', err)
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <Loader2 className="w-6 h-6 text-agri-500 mx-auto animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[400px] bg-neutral-50 rounded-xl border border-neutral-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-white border-b border-neutral-200 flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-agri-600" />
        <span className="text-sm font-semibold text-neutral-900">Deal Chat</span>
      </div>

      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-3"
      >
        {messages.length === 0 ? (
          <p className="text-center text-xs text-neutral-400 mt-10">
            No messages yet. Send a greeting to start!
          </p>
        ) : (
          messages.map((m) => {
            const isMe = m.senderId === user?.id
            return (
              <div 
                key={m.id} 
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div 
                  className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${
                    isMe 
                      ? 'bg-agri-600 text-white rounded-tr-none' 
                      : 'bg-white border border-neutral-200 text-neutral-800 rounded-tl-none'
                  }`}
                >
                  <p>{m.content}</p>
                </div>
                <span className="text-[10px] text-neutral-400 mt-1 px-1">
                  {isMe ? 'You' : m.sender.name} &middot; {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )
          })
        )}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} className="p-3 bg-white border-t border-neutral-200 flex gap-2">
        <input
          type="text"
          placeholder="Type your message..."
          value={newMsg}
          onChange={(e) => setNewMsg(e.target.value)}
          className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-agri-500"
        />
        <Button 
          type="submit" 
          variant="primary" 
          size="sm" 
          disabled={!newMsg.trim() || sending}
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </form>
    </div>
  )
}

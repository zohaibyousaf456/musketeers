"use client"

import { useState, useEffect, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Card, CardContent } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Send, ArrowLeft, Users } from "lucide-react"

interface ChatMessage {
  id: string
  content: string
  senderId: string
  senderUsername: string
  createdAt: string
  isOwn: boolean
}

interface Conversation {
  userId: string
  username: string
  lastMessage?: string
  lastMessageTime?: string
  unreadCount?: number
}

interface ChatModalProps {
  isOpen: boolean
  onClose: () => void
  targetUser: {
    id: string
    username: string
  } | null
}

export default function ChatModal({ isOpen, onClose, targetUser: initialTargetUser }: ChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedUser, setSelectedUser] = useState<{ id: string; username: string } | null>(initialTargetUser)
  const [newMessage, setNewMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  // Fetch current user ID
  const fetchCurrentUser = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setCurrentUserId(data.id)
        return data.id
      }
    } catch (error) {
      console.error("Failed to fetch current user:", error)
    }
    return null
  }

  // Fetch list of conversations
  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch("/api/chat/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setConversations(data)
      }
    } catch (error) {
      console.error("Failed to fetch conversations:", error)
    }
  }

  const fetchMessages = async () => {
    if (!selectedUser) return

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/chat/messages?userId=${selectedUser.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        let userId = currentUserId
        if (!userId) {
          userId = await fetchCurrentUser()
        }
        setMessages(data.map((msg: any) => ({
          id: msg.id,
          content: msg.content,
          senderId: typeof msg.sender === 'object' ? msg.sender._id : msg.sender,
          senderUsername: msg.sender?.username || "Unknown",
          createdAt: msg.createdAt,
          isOwn: (typeof msg.sender === 'object' ? msg.sender._id : msg.sender) === userId
        })))
      }
    } catch (error) {
      toast("Error", {
        description: "Failed to load messages",
      })
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedUser) return

    setIsLoading(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/chat/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ receiverId: selectedUser.id, content: newMessage }),
      })

      if (response.ok) {
        const data = await response.json()
        setMessages((prev) => [...prev, {
          id: data.id,
          content: data.content,
          senderId: data.sender.id || data.sender,
          senderUsername: data.sender.username || 'You',
          createdAt: data.createdAt,
          isOwn: true
        }])
        setNewMessage("")
      } else {
        toast("Error", {
          description: "Failed to send message",
        })
      }
    } catch (error) {
      toast("Error", {
        description: "Something went wrong",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  // Set initial target user
  useEffect(() => {
    if (initialTargetUser) {
      setSelectedUser(initialTargetUser)
    }
  }, [initialTargetUser])

  // Fetch current user on mount
  useEffect(() => {
    if (isOpen && !currentUserId) {
      fetchCurrentUser()
    }
  }, [isOpen])

  // Fetch conversations or messages based on state
  useEffect(() => {
    if (isOpen) {
      if (selectedUser) {
        fetchMessages()
        // Set up polling for real-time updates
        const interval = setInterval(fetchMessages, 2000)
        return () => clearInterval(interval)
      } else {
        fetchConversations()
        // Set up polling for conversation list
        const interval = setInterval(fetchConversations, 5000)
        return () => clearInterval(interval)
      }
    }
  }, [isOpen, selectedUser])

  const handleClose = () => {
    setMessages([])
    setNewMessage("")
    setSelectedUser(initialTargetUser)
    onClose()
  }

  const handleSelectConversation = (user: { id: string; username: string }) => {
    setSelectedUser(user)
  }

  const handleBackToList = () => {
    setSelectedUser(null)
    setMessages([])
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md h-[500px] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            {selectedUser ? (
              <>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleBackToList}
                    className="h-8 w-8 p-0"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-sm bg-gradient-to-br from-cyan-500 to-cyan-600 text-white">
                      {selectedUser.username[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span>{selectedUser.username}</span>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-cyan-600" />
                <span>Messages</span>
              </div>
            )}
          </DialogTitle>
        </DialogHeader>

        {selectedUser ? (
          <>
            <ScrollArea className="flex-1 pr-4" ref={scrollAreaRef}>
              <div className="space-y-3">
                {messages.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <p>No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div key={message.id} className={`flex ${message.isOwn ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-lg px-3 py-2 ${
                          message.isOwn 
                            ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white" 
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <p className={`text-xs mt-1 ${message.isOwn ? "text-cyan-100" : "text-slate-500"}`}>
                          {new Date(message.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>

            <div className="flex space-x-2 pt-4 border-t">
              <Input
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    sendMessage()
                  }
                }}
                disabled={isLoading}
                className="border-slate-200 focus:border-cyan-500 focus:ring-cyan-500 rounded-xl"
              />
              <Button 
                onClick={sendMessage} 
                disabled={!newMessage.trim() || isLoading}
                className="gradient-primary rounded-xl"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : (
          <ScrollArea className="flex-1">
            <div className="space-y-2">
              {conversations.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <Users className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p>No conversations yet</p>
                  <p className="text-sm mt-1">Start chatting with other users!</p>
                </div>
              ) : (
                conversations.map((conv) => (
                  <Card 
                    key={conv.userId}
                    className="cursor-pointer hover:bg-slate-50 transition-colors"
                    onClick={() => handleSelectConversation({ id: conv.userId, username: conv.username })}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-cyan-600 text-white">
                            {conv.username[0].toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm">{conv.username}</p>
                          {conv.lastMessage && (
                            <p className="text-xs text-slate-500 truncate">{conv.lastMessage}</p>
                          )}
                        </div>
                        {conv.lastMessageTime && (
                          <span className="text-xs text-slate-400">
                            {new Date(conv.lastMessageTime).toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  )
}
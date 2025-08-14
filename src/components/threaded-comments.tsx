"use client"

import { useState } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { 
  MessageCircle, 
  ChevronDown, 
  ChevronUp, 
  Send, 
  Reply,
  User
} from "lucide-react"
import { useRouter } from "next/navigation"

interface Comment {
  id: string
  content: string
  author: { 
    id: string
    username: string 
    name: string
  }
  createdAt: string
  replies?: Comment[]
  replyCount?: number
  parentComment?: string
}

interface ThreadedCommentsProps {
  postId: string
  comments: Comment[]
  onCommentAdded: (comment: Comment) => void
  currentUserId?: string
}

function CommentItem({ 
  comment, 
  postId, 
  depth = 0, 
  onReply,
  currentUserId 
}: { 
  comment: Comment
  postId: string
  depth?: number
  onReply: (comment: Comment) => void
  currentUserId?: string
}) {
  const [isExpanded, setIsExpanded] = useState(true)
  const [showReplyInput, setShowReplyInput] = useState(false)
  const [replyContent, setReplyContent] = useState("")
  const [isReplying, setIsReplying] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const handleReply = async () => {
    if (!replyContent.trim()) return

    setIsReplying(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          content: replyContent,
          parentCommentId: comment.id 
        }),
      })

      if (response.ok) {
        const newReply = await response.json()
        
        // Add the new reply to the comment's replies
        const replyWithAuthor = {
          ...newReply,
          replies: [],
          replyCount: 0
        }
        
        if (!comment.replies) {
          comment.replies = []
        }
        comment.replies.push(replyWithAuthor)
        
        onReply(replyWithAuthor)
        setReplyContent("")
        setShowReplyInput(false)
        toast("Success", { description: "Reply added!" })
      }
    } catch (error) {
      toast("Error", { description: "Failed to add reply" })
    } finally {
      setIsReplying(false)
    }
  }

  const hasReplies = comment.replies && comment.replies.length > 0

  return (
    <div className={`${depth > 0 ? 'ml-8' : ''}`}>
      <div className="flex space-x-3 mb-3">
        <Avatar 
          className="h-8 w-8 cursor-pointer hover:ring-2 hover:ring-cyan-400 transition-all"
          onClick={() => router.push(`/profile/${comment.author.username}`)}
        >
          <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-cyan-600 text-white text-xs">
            {comment.author.username[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1">
          <div className="bg-slate-50 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 mb-1">
              <p 
                className="font-semibold text-sm text-slate-800 cursor-pointer hover:text-cyan-600 transition-colors"
                onClick={() => router.push(`/profile/${comment.author.username}`)}
              >
                {comment.author.name || comment.author.username}
              </p>
              <span className="text-xs text-slate-400">
                {new Date(comment.createdAt).toLocaleDateString()}
              </span>
            </div>
            <p className="text-slate-700 text-sm">{comment.content}</p>
          </div>
          
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={() => setShowReplyInput(!showReplyInput)}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-cyan-600 transition-colors"
            >
              <Reply className="h-3 w-3" />
              Reply
            </button>
            
            {hasReplies && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-cyan-600 transition-colors"
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="h-3 w-3" />
                    Hide {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" />
                    Show {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                  </>
                )}
              </button>
            )}
          </div>

          {showReplyInput && (
            <div className="flex gap-2 mt-3">
              <Input
                placeholder="Write a reply..."
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault()
                    handleReply()
                  }
                }}
                className="text-sm border-slate-200 focus:border-cyan-500 focus:ring-cyan-500 rounded-xl"
                disabled={isReplying}
              />
              <Button
                size="sm"
                onClick={handleReply}
                disabled={!replyContent.trim() || isReplying}
                className="gradient-primary rounded-xl"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          )}

          {hasReplies && isExpanded && (
            <div className="mt-3 space-y-3">
              {comment.replies.map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  postId={postId}
                  depth={depth + 1}
                  onReply={onReply}
                  currentUserId={currentUserId}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ThreadedComments({ 
  postId, 
  comments, 
  onCommentAdded,
  currentUserId 
}: ThreadedCommentsProps) {
  const [newComment, setNewComment] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const handleAddComment = async () => {
    if (!newComment.trim()) return

    setIsSubmitting(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: newComment }),
      })

      if (response.ok) {
        const data = await response.json()
        onCommentAdded({
          ...data,
          replies: [],
          replyCount: 0
        })
        setNewComment("")
        toast("Success", { description: "Comment added!" })
      }
    } catch (error) {
      toast("Error", { description: "Failed to add comment" })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReply = (reply: Comment) => {
    // Force re-render when a reply is added
    onCommentAdded(reply)
  }

  return (
    <div className="space-y-4">
      {/* Add new comment */}
      <div className="flex space-x-3">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-cyan-600 text-white text-xs">
            <User className="h-4 w-4" />
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 flex gap-2">
          <Input
            placeholder="Share your thoughts..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleAddComment()
              }
            }}
            className="border-slate-200 focus:border-cyan-500 focus:ring-cyan-500 rounded-xl"
            disabled={isSubmitting}
          />
          <Button
            size="sm"
            onClick={handleAddComment}
            disabled={!newComment.trim() || isSubmitting}
            className="gradient-primary rounded-xl"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Comments list */}
      {comments.length === 0 ? (
        <div className="text-center py-6">
          <MessageCircle className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-slate-500 text-sm">No comments yet. Be the first to comment!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              postId={postId}
              onReply={handleReply}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      )}
    </div>
  )
}
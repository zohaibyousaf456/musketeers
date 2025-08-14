'use client';

import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { MessageCircle, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Comment {
  id: string;
  content: string;
  author: {
    id: string;
    username: string;
    name: string;
    profilePicture?: string;
  };
  createdAt: string;
  replies?: Comment[];
}

interface CommentThreadProps {
  comment: Comment;
  postId: string;
  depth?: number;
  onReplyAdded?: () => void;
}

export default function CommentThread({ 
  comment, 
  postId, 
  depth = 0,
  onReplyAdded 
}: CommentThreadProps) {
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReplies, setShowReplies] = useState(depth < 2);
  const { toast } = useToast();

  const handleSubmitReply = async () => {
    if (!replyContent.trim()) return;

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: replyContent,
          parentCommentId: comment.id,
        }),
      });

      if (response.ok) {
        setReplyContent('');
        setShowReplyInput(false);
        if (onReplyAdded) {
          onReplyAdded();
        }
        toast.success('Your reply has been posted');
      }
    } catch (error) {
      toast.error('Failed to post reply');
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasReplies = comment.replies && comment.replies.length > 0;
  const replies = comment.replies || [];

  return (
    <div className={`${depth > 0 ? 'ml-8 border-l-2 border-white/10 pl-4' : ''}`}>
      <div className="flex gap-3 mb-2">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-blue-600 text-white text-sm">
            {comment.author.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="bg-white/5 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-white font-medium text-sm">
                {comment.author.name}
              </span>
              <span className="text-gray-500 text-xs">
                {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
              </span>
            </div>
            <p className="text-gray-300 text-sm">{comment.content}</p>
          </div>
          
          <div className="flex items-center gap-2 mt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowReplyInput(!showReplyInput)}
              className="text-gray-400 hover:text-white h-7 px-2"
            >
              <MessageCircle className="h-3 w-3 mr-1" />
              Reply
            </Button>
            
            {hasReplies && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowReplies(!showReplies)}
                className="text-gray-400 hover:text-white h-7 px-2"
              >
                {showReplies ? (
                  <>
                    <ChevronUp className="h-3 w-3 mr-1" />
                    Hide {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3 mr-1" />
                    Show {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                  </>
                )}
              </Button>
            )}
          </div>

          {showReplyInput && (
            <div className="flex gap-2 mt-2">
              <Input
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write a reply..."
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-500"
                onKeyPress={(e) => e.key === 'Enter' && handleSubmitReply()}
              />
              <Button
                onClick={handleSubmitReply}
                disabled={isSubmitting || !replyContent.trim()}
                size="sm"
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          )}

          {hasReplies && showReplies && (
            <div className="mt-3 space-y-3">
              {replies.map((reply) => (
                <CommentThread
                  key={reply.id}
                  comment={reply}
                  postId={postId}
                  depth={depth + 1}
                  onReplyAdded={onReplyAdded}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
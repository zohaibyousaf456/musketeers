'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { UserPlus, Sparkles } from 'lucide-react';

interface SuggestedUser {
  id: string;
  username: string;
  name: string;
  profilePicture?: string;
  bio?: string;
  sharedInterests: string[];
}

export default function FriendSuggestions() {
  const [suggestions, setSuggestions] = useState<SuggestedUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const fetchSuggestions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/users/suggestions', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setSuggestions(data);
      }
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollow = async (userId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/users/${userId}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.following) {
          setFollowingIds(prev => new Set(prev).add(userId));
          toast.success('User followed successfully');
        } else {
          setFollowingIds(prev => {
            const newSet = new Set(prev);
            newSet.delete(userId);
            return newSet;
          });
        }

        setSuggestions(prev => prev.filter(s => s.id !== userId));
      }
    } catch (error) {
      toast.error('Failed to follow user');
    }
  };

  useEffect(() => {
    fetchSuggestions();
  }, []);

  if (isLoading) {
    return (
      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
        <CardHeader>
          <CardTitle className="text-slate-700 flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Friend Suggestions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-400">Loading suggestions...</p>
        </CardContent>
      </Card>
    );
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <Card className="bg-white/10 backdrop-blur-sm border-white/20">
      <CardHeader>
        <CardTitle className="text-slate-700 flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Friend Suggestions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {suggestions.map((user) => (
          <div key={user.id} className="flex items-start gap-3">
            <Avatar>
              <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-blue-600 text-white">
                {user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-slate-700 font-medium truncate">{user.name}</p>
              <p className="text-gray-400 text-sm">@{user.username}</p>
              {user.sharedInterests.length > 0 && (
                <p className="text-cyan-400 text-xs mt-1">
                  {user.sharedInterests.length} shared interest{user.sharedInterests.length > 1 ? 's' : ''}
                </p>
              )}
            </div>
            <Button
              size="sm"
              onClick={() => handleFollow(user.id)}
              disabled={followingIds.has(user.id)}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
            >
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

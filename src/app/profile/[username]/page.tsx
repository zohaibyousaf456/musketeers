'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import SearchModal from '@/components/search-modal';
import ChatModal from '@/components/chat-modal';
import {
  User,
  Mail,
  Calendar,
  Edit2,
  Save,
  X,
  UserPlus,
  UserCheck,
  Heart,
  MessageCircle,
  ArrowLeft,
  Sparkles,
  Users,
  BookOpen,
  MessageSquare,
  Search
} from 'lucide-react';

interface UserProfile {
  id: string;
  username: string;
  email: string;
  name: string;
  bio?: string;
  profilePicture?: string;
  interests: string[];
  following: string[];
  followers: string[];
  createdAt: string;
}

interface Post {
  id: string;
  content: string;
  image?: string;
  author: {
    id: string;
    username: string;
    name: string;
  };
  likes: string[];
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  isLiked?: boolean;
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();
  const username = params.username as string;
  const [user, setUser] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    bio: '',
    interests: [] as string[],
  });
  const [newInterest, setNewInterest] = useState('');
  const { toast } = useToast();

  const fetchUserProfile = async () => {
    try {
      const token = localStorage.getItem('token');

      // First get current user ID
      const meResponse = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });

      let currentUserIdLocal: string | null = null;
      if (meResponse.ok) {
        const currentUser = await meResponse.json();
        currentUserIdLocal = currentUser.id;
        setCurrentUserId(currentUser.id);
        setCurrentUsername(currentUser.username);
      }

      // Then fetch profile
      const userResponse = await fetch(`/api/users/by-username/${username}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (userResponse.ok) {
        const userData = await userResponse.json();
        setUser(userData);
        setEditForm({
          name: userData.name,
          bio: userData.bio || '',
          interests: userData.interests,
        });

        // Check if current user follows this profile
        if (currentUserIdLocal) {
          const isUserFollowing = userData.followers.some((followerId: string) => followerId === currentUserIdLocal);
          setIsFollowing(isUserFollowing);
        }
      } else {
        toast('Error', { description: 'User not found' });
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    }
  };

  const fetchUserPosts = async () => {
    if (!user) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/users/${user.id}/posts`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setPosts(data);
      }
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editForm),
      });

      if (response.ok) {
        const updatedUser = await response.json();
        setUser(updatedUser);
        setIsEditing(false);
        toast('Success', { description: 'Profile updated successfully' });
      }
    } catch {
      toast('Error', { description: 'Failed to update profile' });
    }
  };

  const handleFollow = async () => {
    if (!user) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/users/${user.id}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setIsFollowing(data.following);
        // Update follower count immediately
        if (user) {
          setUser(prev => prev ? {
            ...prev,
            followers: data.following
              ? [...prev.followers, currentUserId as string]
              : prev.followers.filter(id => id !== currentUserId)
          } : null);
        }
        toast('Success', {
          description: data.following ? 'User followed!' : 'User unfollowed!'
        });
      }
    } catch {
      toast('Error', { description: 'Failed to follow user' });
    }
  };

  const handleLikePost = async (postId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/posts/${postId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setPosts(prev =>
          prev.map(p =>
            p.id === postId
              ? { ...p, likesCount: data.likesCount, isLiked: data.liked }
              : p
          )
        );
      }
    } catch (error) {
      console.error('Failed to like post:', error);
    }
  };

  const addInterest = () => {
    if (newInterest && !editForm.interests.includes(newInterest)) {
      setEditForm({
        ...editForm,
        interests: [...editForm.interests, newInterest],
      });
      setNewInterest('');
    }
  };

  const removeInterest = (interest: string) => {
    setEditForm({
      ...editForm,
      interests: editForm.interests.filter(i => i !== interest),
    });
  };

  useEffect(() => {
    fetchUserProfile();
  }, [username]);

  useEffect(() => {
    if (user) {
      fetchUserPosts();
    }
  }, [user]);

  useEffect(() => {
    setIsLoading(false);
  }, [user, posts]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-cyan-600 font-semibold font-[family-name:var(--font-open-sans)]">
          Loading profile...
        </div>
      </div>
    );
  }

  const isOwnProfile = currentUserId === user.id;

  const handleChatUser = () => {
    if (user) {
      setIsChatOpen(true);
    }
  };

  const handleChatUserFromSearch = () => {
    setIsChatOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-lg border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/dashboard')}
                className="text-slate-600 hover:text-slate-800"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="h-8 w-px bg-slate-200" />
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-600 to-cyan-700 bg-clip-text text-transparent font-[family-name:var(--font-work-sans)]">
                  ConnectHub
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsSearchOpen(true)}
                className="btn-hover border-cyan-200 text-cyan-700 hover:bg-cyan-50 font-[family-name:var(--font-open-sans)]"
              >
                <Search className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsChatOpen(true)}
                className="btn-hover border-cyan-200 text-cyan-700 hover:bg-cyan-50 font-[family-name:var(--font-open-sans)]"
              >
                <MessageSquare className="h-4 w-4" />
              </Button>
              {currentUsername && (
                  <Avatar
                      className="ring-2 ring-cyan-100 cursor-pointer hover:ring-cyan-300 transition-all"
                      onClick={() => router.push(`/profile/${currentUsername}`)}
                  >
                      <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-cyan-600 text-white font-semibold">
                          {currentUsername[0].toUpperCase()}
                      </AvatarFallback>
                  </Avatar>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Profile Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Left Sidebar - Profile Info */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="card-professional border-0 shadow-xl">
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <Avatar className="h-24 w-24 ring-4 ring-cyan-100 mb-4">
                    <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-cyan-600 text-white text-2xl font-bold">
                      {user.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  {isEditing ? (
                    <div className="w-full space-y-3">
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Name"
                        className="border-slate-200 focus:border-cyan-500 focus:ring-cyan-500 rounded-xl"
                      />
                      <Textarea
                        value={editForm.bio}
                        onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                        placeholder="Bio"
                        className="border-slate-200 focus:border-cyan-500 focus:ring-cyan-500 rounded-xl"
                        rows={3}
                      />
                    </div>
                  ) : (
                    <>
                      <h2 className="text-xl font-bold text-slate-800 font-[family-name:var(--font-work-sans)]">
                        {user.name}
                      </h2>
                      <p className="text-cyan-600 font-medium">@{user.username}</p>
                      {user.bio && (
                        <p className="text-slate-600 mt-3 text-sm font-[family-name:var(--font-open-sans)]">
                          {user.bio}
                        </p>
                      )}
                    </>
                  )}

                  <div className="flex justify-around w-full mt-6 pt-6 border-t border-slate-100">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-slate-800">{user.followers.length}</div>
                      <div className="text-xs text-slate-500 font-[family-name:var(--font-open-sans)]">Followers</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-slate-800">{user.following.length}</div>
                      <div className="text-xs text-slate-500 font-[family-name:var(--font-open-sans)]">Following</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-slate-800">{posts.length}</div>
                      <div className="text-xs text-slate-500 font-[family-name:var(--font-open-sans)]">Posts</div>
                    </div>
                  </div>

                  <div className="w-full mt-6 space-y-3">
                    {isOwnProfile ? (
                      isEditing ? (
                        <>
                          <Button
                            onClick={handleSaveProfile}
                            className="w-full gradient-primary text-white font-semibold rounded-xl btn-hover shadow-lg"
                          >
                            <Save className="h-4 w-4 mr-2" />
                            Save Changes
                          </Button>
                          <Button
                            onClick={() => setIsEditing(false)}
                            variant="outline"
                            className="w-full border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl"
                          >
                            <X className="h-4 w-4 mr-2" />
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          onClick={() => setIsEditing(true)}
                          variant="outline"
                          className="w-full border-cyan-200 text-cyan-700 hover:bg-cyan-50 rounded-xl"
                        >
                          <Edit2 className="h-4 w-4 mr-2" />
                          Edit Profile
                        </Button>
                      )
                    ) : (
                      <>
                        <Button
                          onClick={handleFollow}
                          className={`w-full rounded-xl font-semibold ${
                            isFollowing
                              ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                              : "gradient-primary text-white btn-hover shadow-lg"
                          }`}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck className="h-4 w-4 mr-2" />
                              Following
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-4 w-4 mr-2" />
                              Follow
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={handleChatUser}
                          variant="outline"
                          className="w-full border-cyan-200 text-cyan-700 hover:bg-cyan-50 rounded-xl mt-2"
                        >
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Message
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Interests Card */}
            <Card className="card-professional border-0 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-slate-700 font-[family-name:var(--font-work-sans)] flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-cyan-500" />
                  Interests
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input
                        value={newInterest}
                        onChange={(e) => setNewInterest(e.target.value)}
                        placeholder="Add interest"
                        className="border-slate-200 focus:border-cyan-500 rounded-xl text-sm"
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addInterest())}
                      />
                      <Button
                        onClick={addInterest}
                        size="sm"
                        className="gradient-primary text-white rounded-xl"
                      >
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {editForm.interests.map((interest) => (
                        <span
                          key={interest}
                          className="px-3 py-1 bg-gradient-to-r from-cyan-100 to-cyan-200 text-cyan-800 text-xs font-medium rounded-full border border-cyan-200 flex items-center gap-1"
                        >
                          {interest}
                          <button
                            onClick={() => removeInterest(interest)}
                            className="ml-1 hover:text-red-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {user.interests.map((interest) => (
                      <span
                        key={interest}
                        className="px-3 py-1 bg-gradient-to-r from-cyan-100 to-cyan-200 text-cyan-800 text-xs font-medium rounded-full border border-cyan-200 font-[family-name:var(--font-open-sans)]"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* User Info Card */}
            <Card className="card-professional border-0 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-slate-700 font-[family-name:var(--font-work-sans)] flex items-center gap-2">
                  <Users className="h-4 w-4 text-cyan-500" />
                  Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <User className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-600 font-[family-name:var(--font-open-sans)]">@{user.username}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-600 font-[family-name:var(--font-open-sans)]">{user.email}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-600 font-[family-name:var(--font-open-sans)]">
                    Joined {new Date(user.createdAt).toLocaleDateString('en-US', {
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content - Posts */}
          <div className="lg:col-span-3">
            <Card className="card-professional border-0 shadow-xl mb-6">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-slate-800 font-[family-name:var(--font-work-sans)] flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-cyan-500" />
                  Posts
                </CardTitle>
              </CardHeader>
            </Card>

            {posts.length === 0 ? (
              <Card className="card-professional border-0 shadow-lg">
                <CardContent className="text-center py-12">
                  <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 text-lg font-[family-name:var(--font-open-sans)]">No posts yet</p>
                  <p className="text-slate-400 text-sm mt-1">
                    When {isOwnProfile ? 'you' : 'they'} share something, it will appear here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                {posts.map((post) => (
                  <Card key={post.id} className="card-professional border-0 shadow-lg animate-slide-up">
                    <CardContent className="pt-6">
                      <p className="text-slate-700 mb-4 leading-relaxed font-[family-name:var(--font-open-sans)]">
                        {post.content}
                      </p>
                      {post.image && (
                        <img
                          src={post.image}
                          alt="Post"
                          className="rounded-xl w-full mb-4 shadow-md"
                        />
                      )}
                      <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                        <div className="flex items-center gap-6">
                          <button
                            onClick={() => handleLikePost(post.id)}
                            className={`flex items-center gap-2 transition-all duration-200 ${
                              post.isLiked
                                ? 'text-red-500 hover:text-red-600'
                                : 'text-slate-500 hover:text-red-500'
                            } font-[family-name:var(--font-open-sans)]`}
                          >
                            <Heart className={`h-5 w-5 ${post.isLiked ? 'fill-current' : ''}`} />
                            <span className="text-sm font-medium">{post.likesCount}</span>
                          </button>
                          <div className="flex items-center gap-2 text-slate-500">
                            <MessageCircle className="h-5 w-5" />
                            <span className="text-sm font-medium font-[family-name:var(--font-open-sans)]">
                              {post.commentsCount}
                            </span>
                          </div>
                        </div>
                        <span className="text-sm text-slate-400 font-[family-name:var(--font-open-sans)]">
                          {new Date(post.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: new Date(post.createdAt).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
                          })}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onChatUser={handleChatUserFromSearch}
      />

      {/* Chat Modal */}
      {user && !isOwnProfile && (
        <ChatModal
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          targetUser={{ id: user.id, username: user.username }}
        />
      )}

      {/* Chat Modal for current user's general chats */}
      {isOwnProfile && (
        <ChatModal
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          targetUser={null}
        />
      )}
    </div>
  );
}

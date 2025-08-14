import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import dbConnect from '@/lib/mongodb';
import Post from '@/models/Post';
import Comment from '@/models/Comment';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'admin123';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    
    // Get current user from token if available
    let currentUserId: string | null = null;
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
        currentUserId = decoded.userId;
      } catch {
        // Token invalid, continue without user context
      }
    }
    
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query) {
      return NextResponse.json([]);
    }

    const posts = await Post.find({
      content: { $regex: query, $options: 'i' },
    })
      .populate('author', 'username name profilePicture')
      .sort({ createdAt: -1 })
      .limit(20);

    // Fetch comments for all posts
    const postIds = posts.map(post => post._id);
    const comments = await Comment.find({ post: { $in: postIds } })
      .populate('author', 'username name profilePicture')
      .sort({ createdAt: -1 });

    // Group comments by post
    const commentsByPost = new Map();
    comments.forEach(comment => {
      const postId = comment.post.toString();
      if (!commentsByPost.has(postId)) {
        commentsByPost.set(postId, []);
      }
      commentsByPost.get(postId).push({
        id: comment._id,
        content: comment.content,
        author: comment.author,
        createdAt: comment.createdAt,
      });
    });

    let currentUserData = null;
    if (currentUserId) {
      currentUserData = await User.findById(currentUserId).select('following');
    }

    const formattedPosts = posts.map(post => ({
      id: post._id,
      content: post.content,
      image: post.image,
      author: {
        ...post.author.toObject(),
        isFollowing: currentUserData ? currentUserData.following.some((id: any) => id.toString() === post.author._id.toString()) : false,
      },
      likes: post.likes,
      likesCount: post.likesCount,
      commentsCount: post.commentsCount,
      createdAt: post.createdAt,
      isLiked: currentUserId ? post.likes.some((id: any) => id.toString() === currentUserId) : false,
      comments: commentsByPost.get(post._id.toString()) || [],
    }));

    return NextResponse.json(formattedPosts);
  } catch (error) {
    console.error('Search posts error:', error);
    return NextResponse.json(
      { error: 'Failed to search posts' },
      { status: 500 }
    );
  }
}
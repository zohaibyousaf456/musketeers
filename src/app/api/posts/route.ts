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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    const posts = await Post.find()
      .populate('author', 'username name profilePicture')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments();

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

    return NextResponse.json({
      posts: formattedPosts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Get posts error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch posts' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const token = request.headers.get('authorization')?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json(
        { error: 'No token provided' },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    
    const formData = await request.formData();
    const content = formData.get('content') as string;
    const imageFile = formData.get('image') as File | null;

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 }
      );
    }

    if (content.length > 280) {
      return NextResponse.json(
        { error: 'Content must be 280 characters or less' },
        { status: 400 }
      );
    }

    // Convert image to base64 for storage
    let imageUrl: string | undefined;
    if (imageFile) {
      const bytes = await imageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      imageUrl = `data:${imageFile.type};base64,${buffer.toString('base64')}`;
    }
    
    const post = await Post.create({
      author: decoded.userId,
      content,
      image: imageUrl,
      likes: [],
      comments: [],
    });

    const populatedPost = await Post.findById(post._id)
      .populate('author', 'username name profilePicture');

    if (!populatedPost) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: populatedPost._id,
      content: populatedPost.content,
      image: populatedPost.image,
      author: populatedPost.author,
      likes: populatedPost.likes,
      likesCount: populatedPost.likesCount,
      commentsCount: populatedPost.commentsCount,
      createdAt: populatedPost.createdAt,
    });
  } catch (error) {
    console.error('Create post error:', error);
    return NextResponse.json(
      { error: 'Failed to create post' },
      { status: 500 }
    );
  }
}

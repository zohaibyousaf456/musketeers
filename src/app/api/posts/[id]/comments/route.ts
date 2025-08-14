import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import dbConnect from '@/lib/mongodb';
import Post from '@/models/Post';
import Comment from '@/models/Comment';

const JWT_SECRET = process.env.JWT_SECRET || 'admin123';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await dbConnect();
    
    // Recursive function to populate replies
    const populateReplies = async (commentId: any): Promise<any> => {
      const comment = await Comment.findById(commentId)
        .populate('author', 'username name profilePicture')
        .lean();
      
      if (!comment) return null;
      
      if (comment.replies && comment.replies.length > 0) {
        const populatedReplies = await Promise.all(
          comment.replies.map((replyId: any) => populateReplies(replyId))
        );
        comment.replies = populatedReplies.filter(Boolean);
      }
      
      return comment;
    };
    
    // Get top-level comments
    const topLevelComments = await Comment.find({ 
      post: params.id, 
      parentComment: null 
    }).lean();
    
    // Populate each comment with its nested replies
    const populatedComments = await Promise.all(
      topLevelComments.map((comment: any) => populateReplies(comment._id))
    );

    const formattedComments = populatedComments.map((comment: any) => ({
      id: comment._id,
      content: comment.content,
      author: comment.author,
      createdAt: comment.createdAt,
      replies: comment.replies || [],
      replyCount: comment.replies ? comment.replies.length : 0,
    }));

    return NextResponse.json(formattedComments);
  } catch (error) {
    console.error('Get comments error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch comments' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    const body = await request.json();
    const { content, parentCommentId } = body;

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 }
      );
    }

    const post = await Post.findById(params.id);
    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }

    const comment = await Comment.create({
      author: decoded.userId,
      post: params.id,
      content,
      parentComment: parentCommentId || undefined,
    });

    if (parentCommentId) {
      await Comment.findByIdAndUpdate(
        parentCommentId,
        { $push: { replies: comment._id } }
      );
    } else {
      post.comments.push(comment._id as any);
      post.commentsCount = post.comments.length;
      await post.save();
    }

    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'username name profilePicture');

    if (!populatedComment) {
      return NextResponse.json(
        { error: 'Comment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: populatedComment._id,
      content: populatedComment.content,
      author: populatedComment.author,
      createdAt: populatedComment.createdAt,
      parentComment: populatedComment.parentComment,
    });
  } catch (error) {
    console.error('Create comment error:', error);
    return NextResponse.json(
      { error: 'Failed to create comment' },
      { status: 500 }
    );
  }
}
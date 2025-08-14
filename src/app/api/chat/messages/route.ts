import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import dbConnect from '@/lib/mongodb';
import Message from '@/models/Message';

const JWT_SECRET = process.env.JWT_SECRET || 'admin123';

export async function GET(request: NextRequest) {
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
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID required' },
        { status: 400 }
      );
    }

    const messages = await Message.find({
      $or: [
        { sender: decoded.userId, receiver: userId },
        { sender: userId, receiver: decoded.userId },
      ],
    })
      .populate('sender', 'username name profilePicture')
      .populate('receiver', 'username name profilePicture')
      .sort({ createdAt: 1 });

    const formattedMessages = messages.map(message => ({
      id: message._id,
      content: message.content,
      sender: message.sender,
      receiver: message.receiver,
      read: message.read,
      createdAt: message.createdAt,
    }));

    await Message.updateMany(
      { sender: userId, receiver: decoded.userId, read: false },
      { read: true }
    );

    return NextResponse.json(formattedMessages);
  } catch (error) {
    console.error('Get messages error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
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
    const body = await request.json();
    const { receiverId, content } = body;

    if (!receiverId || !content) {
      return NextResponse.json(
        { error: 'Receiver and content are required' },
        { status: 400 }
      );
    }

    const message = await Message.create({
      sender: decoded.userId,
      receiver: receiverId,
      content,
      read: false,
    });

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username name profilePicture')
      .populate('receiver', 'username name profilePicture');

    if (!populatedMessage) {
      return NextResponse.json(
        { error: 'Message not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: populatedMessage._id,
      content: populatedMessage.content,
      sender: populatedMessage.sender,
      receiver: populatedMessage.receiver,
      read: populatedMessage.read,
      createdAt: populatedMessage.createdAt,
    });
  } catch (error) {
    console.error('Send message error:', error);
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import dbConnect from '@/lib/mongodb';
import Message from '@/models/Message';
import User from '@/models/User';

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

    // Find all unique conversations for the user
    const messages = await Message.find({
      $or: [
        { sender: decoded.userId },
        { receiver: decoded.userId }
      ]
    })
      .sort({ createdAt: -1 })
      .populate('sender', 'username name')
      .populate('receiver', 'username name');

    // Group messages by conversation partner
    const conversationsMap = new Map();

    messages.forEach(message => {
      const partnerId = message.sender._id.toString() === decoded.userId 
        ? message.receiver._id.toString()
        : message.sender._id.toString();
      
      const partnerUsername = message.sender._id.toString() === decoded.userId 
        ? message.receiver.username
        : message.sender.username;

      if (!conversationsMap.has(partnerId)) {
        conversationsMap.set(partnerId, {
          userId: partnerId,
          username: partnerUsername,
          lastMessage: message.content,
          lastMessageTime: message.createdAt,
        });
      }
    });

    const conversations = Array.from(conversationsMap.values());

    return NextResponse.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch conversations' },
      { status: 500 }
    );
  }
}
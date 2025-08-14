import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import dbConnect from '@/lib/mongodb';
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

    const currentUser = await User.findById(decoded.userId);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const followingIds = currentUser.following.map(id => id.toString());
    followingIds.push(decoded.userId);

    const suggestions = await User.find({
      _id: { $nin: followingIds },
      interests: { $in: currentUser.interests },
    })
      .select('username name profilePicture bio interests')
      .limit(5);

    const formattedSuggestions = suggestions.map(user => ({
      id: user._id,
      username: user.username,
      name: user.name,
      profilePicture: user.profilePicture,
      bio: user.bio,
      sharedInterests: user.interests.filter(interest =>
        currentUser.interests.includes(interest)
      ),
    }));

    formattedSuggestions.sort((a, b) =>
      b.sharedInterests.length - a.sharedInterests.length
    );

    return NextResponse.json(formattedSuggestions);
  } catch (error) {
    console.error('Get suggestions error:', error);
    return NextResponse.json(
      { error: 'Failed to get suggestions' },
      { status: 500 }
    );
  }
}

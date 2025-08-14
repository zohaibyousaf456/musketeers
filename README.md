# ConnectHub - Social Media Platform

A full-featured social media platform built with Next.js, MongoDB, and WebSocket for real-time features.

## Features

### Core Features
- **User Authentication**: JWT-based authentication with secure password hashing using bcrypt
- **User Profiles**: Customizable profiles with bio, interests, and profile pictures
- **Posts System**: Create posts with text (280 char limit) and optional images
- **Social Interactions**: Like posts, comment with nested replies
- **Real-time Updates**: WebSocket implementation for live chat, likes, and comments
- **Search & Discovery**: Search users and posts
- **Friends Suggestions**: Interest-based friend recommendations
- **Follow System**: Follow/unfollow users to build your network

### Bonus Features
- **Nested Comment Replies**: Threaded comments with collapsible replies
- **Real-time Chat**: One-on-one messaging with WebSocket

## Tech Stack

- **Frontend**: Next.js 15.4.6, TypeScript, Tailwind CSS v4
- **Backend**: Next.js API Routes, Node.js with Socket.io
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT tokens with bcryptjs
- **Real-time**: Socket.io for WebSocket connections
- **UI Components**: Radix UI with shadcn/ui

## Prerequisites

- Node.js 18+ 
- MongoDB (local or cloud instance)
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd assessment-main
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration:
```env
MONGODB_URI=mongodb://localhost:27017/connecthub
JWT_SECRET=secret-admin123-here-change-in-production
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

5. Start MongoDB (if running locally):
```bash
mongod
```

6. Run the development server:
```bash
npm run dev
```

7. Open [http://localhost:3000](http://localhost:3000) in your browser

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register with interests selection
- `POST /api/auth/login` - Login returns JWT token
- `GET /api/auth/me` - Get current user
- `PATCH /api/profile` - Update profile

### Posts
- `POST /api/posts` - Create post (text + optional image)
- `GET /api/posts` - Get paginated feed
- `GET /api/posts/[id]` - Get specific post
- `DELETE /api/posts/[id]` - Delete own post
- `GET /api/users/[id]/posts` - Get user's posts

### Social Interactions
- `POST /api/posts/[id]/like` - Like/unlike post
- `POST /api/posts/[id]/comments` - Add comment (supports nested replies)
- `GET /api/posts/[id]/comments` - Get comments with replies

### Search & Discovery
- `GET /api/search/users?q=query` - Search users
- `GET /api/search/posts?q=query` - Search posts
- `GET /api/users/suggestions` - Get friend suggestions based on interests

### User Management
- `POST /api/users/[id]/follow` - Follow/unfollow user
- `GET /api/users/[username]` - Get user profile by username

### Real-time Chat
- `GET /api/chat/messages?userId=[id]` - Get chat messages
- `POST /api/chat/messages` - Send message

## Project Structure

```
├── app/                    # Next.js App Router
│   └── api/               # API routes
├── src/
│   ├── app/              # Pages and layouts
│   │   ├── (auth)/       # Auth pages (login/register)
│   │   ├── dashboard/    # Main app dashboard
│   │   └── profile/      # User profile pages
│   └── components/       # React components
├── models/               # MongoDB/Mongoose models
├── contexts/            # React contexts (Auth, Socket)
├── lib/                 # Utilities and database connection
└── server.js           # Custom server with WebSocket support
```

## Key Features Implementation

### Authentication Flow
1. Users register with username, email, password, and select at least 3 interests
2. Passwords are hashed using bcryptjs before storage
3. JWT tokens are generated on login and stored in localStorage
4. Protected routes verify JWT tokens in request headers

### Real-time Features
- WebSocket server runs alongside Next.js
- Live updates for:
  - Chat messages
  - Post likes
  - New comments
  - User typing indicators

### Friends Suggestions Algorithm
- Finds users with shared interests
- Excludes already followed users
- Sorts by number of shared interests

### Nested Comments
- Comments can have replies
- Replies can be nested multiple levels deep
- Collapsible thread view
- Real-time updates via WebSocket

## Development Commands

```bash
npm run dev      # Start development server with WebSocket
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

## Testing the Application

1. **Register**: Create an account with at least 3 interests
2. **Create Posts**: Share text posts with optional images
3. **Interact**: Like posts, add comments, reply to comments
4. **Search**: Find users and posts using the search feature
5. **Follow**: Build your network by following other users
6. **Chat**: Send direct messages to other users
7. **Profile**: View and edit your profile at `/profile/[username]`

## Production Considerations

Before deploying to production:

1. **Security**:
   - Use strong JWT secret
   - Implement rate limiting
   - Add CSRF protection
   - Configure CORS properly

2. **Database**:
   - Use MongoDB Atlas or managed service
   - Add proper indexes for performance
   - Implement data validation

3. **File Upload**:
   - Integrate cloud storage (AWS S3, Cloudinary)
   - Implement file size limits
   - Add image optimization

4. **Performance**:
   - Implement caching (Redis)
   - Add CDN for static assets
   - Optimize database queries

5. **Monitoring**:
   - Add error logging (Sentry)
   - Implement analytics
   - Monitor WebSocket connections

## License

This project is part of an assessment task.

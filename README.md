# SocialPlanet — Mini Social Post Application

Full-stack social feed application built for the **3W Business Private Limited — Full Stack Development Internship (Round 1 Task)**, inspired by the **Social** page of the TaskPlanet app.

Users can create accounts, log in, publish posts with **text, image, or both**, browse a public feed, **like** and **comment** with instant UI updates, view saved `@username` lists of likers and commenters, follow other members, search/filter posts, climb the leaderboard, and earn daily social reward points.

---

## Tech Stack

- **Frontend:** React.js 18, Vite, React Router, Axios, Lucide Icons
- **Styling:** Pure modular **CSS** with CSS Custom Properties (Light & Dark themes) — **No TailwindCSS**
- **Backend:** Node.js, Express.js, JWT Authentication, `bcryptjs`, Helmet, CORS, Rate Limiting
- **Database:** MongoDB (Mongoose) — **strictly two collections (`users` and `posts`)**

---

## Folder Structure

```
SocialPlanet/
├── backend/
│   ├── src/
│   │   ├── config/db.js              # MongoDB connection
│   │   ├── models/
│   │   │   ├── User.js               # Collection 1: users
│   │   │   └── Post.js               # Collection 2: posts
│   │   ├── middleware/
│   │   │   ├── auth.js               # JWT protect & optionalAuth
│   │   │   └── errorHandler.js       # Global error handling
│   │   ├── controllers/
│   │   │   ├── authController.js     # Signup, login, me, profile update
│   │   │   ├── postController.js     # CRUD, pagination, search, likes, comments, shares
│   │   │   └── userController.js     # Follow/unfollow, leaderboard, public profile
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── postRoutes.js
│   │   │   └── userRoutes.js
│   │   ├── utils/
│   │   │   ├── generateToken.js
│   │   │   └── seed.js               # Optional demo data seeder
│   │   ├── app.js
│   │   └── server.js
│   ├── render.yaml                   # Render deployment blueprint
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/_redirects             # Netlify SPA routing
│   ├── vercel.json                   # Vercel SPA routing
│   ├── src/
│   │   ├── components/               # Reusable UI components
│   │   ├── context/                  # Auth, Theme, Toast contexts
│   │   ├── pages/                    # SocialFeed, Login, Signup, Leaderboard, Profile
│   │   ├── services/api.js           # Axios client with JWT interceptor
│   │   ├── styles/                   # Pure modular CSS stylesheets
│   │   ├── utils/                    # Formatters & image compression
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## MongoDB Schema (Only 2 Collections)

Verified via `GET /api/health`, which reports the live MongoDB collection list.

### 1. `users`
- `name`, `username` (unique), `email` (unique), `password` (bcrypt hashed, `select: false`)
- `avatar`, `avatarColor`, `bio`, `country`
- `points` (starts at `50`), `walletBalance`, `tier` (`Bronze` → `Diamond`)
- `followers` & `following` (`ObjectId[]` references)
- `rewardStats` (embedded daily social reward counters: `lastResetDate`, `postsToday`, `interactionsToday`, `rewardedPostIds`)

### 2. `posts`
- `author`, `authorUsername`, `authorName`, `authorAvatar`, `authorAvatarColor`, `authorTier`
- `text` *(optional if image is present)*
- `image` *(optional if text is present — supports compressed uploaded files & `https://` URLs)*
- `isPromoted`, `category`
- `likes`: `[{ user, username, name, avatar, createdAt }]` + indexed `likesCount`
- `comments`: `[{ user, username, name, avatar, text, createdAt }]` + indexed `commentsCount`
- `sharesCount`

---

## Key Features Implemented

- **Authentication:** Signup & Login with email/username + password, hashed with `bcryptjs` and persisted with JWT.
- **Flexible Post Creation:** Publish **text only**, **image only**, or **both**. Supports uploading an image from your device (auto-compressed on the client so it never breaks on Render's ephemeral disk) **or** pasting an image URL, plus inline emoji picker and `Promote` toggle.
- **Public Feed:** Visible to all users with TaskPlanet-inspired cards, `#hashtag` highlighting, image lightbox zoom, and relative timestamps.
- **Instant Like & Comment:** Optimistic UI updates for likes with instant sync to MongoDB. Saves the **exact `@username`** of every liker and commenter inside the `posts` document. Clicking `"Liked by ..."` opens a modal listing all usernames.
- **Pagination, Search & Filters:** Server-side paginated feed (`Load More Posts`), indexed filter tabs (`All Post`, `For You`, `Most Liked`, `Most Commented`, `Most Shared`, `Promotions`, `My Posts`), and live search across post text, usernames, and display names.
- **Bonus TaskPlanet Touches:** Daily Social Rewards tracker (`+100 pts` for 1st post of the day, `+5 pts` per post liked & commented), Follow/Unfollow creators, Leaderboard page, Profile page with completion ring & inline editing, Edit/Delete own posts & comments, Share counter + copy link, Light/Dark mode toggle, responsive desktop 3-column layout + mobile blue bottom navigation bar.

---

## API Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/health` | Public | Health status & active MongoDB collection list |
| POST | `/api/auth/signup` | Public | Register a new account (+50 welcome pts) |
| POST | `/api/auth/login` | Public | Login with email or username & password |
| GET | `/api/auth/me` | Private | Get current user profile & daily rewards |
| PATCH | `/api/auth/profile` | Private | Update name, bio, country, or avatar |
| GET | `/api/posts` | Public | Paginated feed (`page`, `limit`, `filter`, `search`, `username`) |
| GET | `/api/posts/:id` | Public | Fetch single post |
| POST | `/api/posts` | Private | Create post (text, image, or both) |
| PATCH | `/api/posts/:id` | Private | Edit own post |
| DELETE | `/api/posts/:id` | Private | Delete own post |
| POST | `/api/posts/:id/like` | Private | Toggle like (saves liker's username) |
| POST | `/api/posts/:id/comments` | Private | Add comment (saves commenter's username) |
| DELETE | `/api/posts/:id/comments/:commentId` | Private | Delete own comment (or comment on own post) |
| POST | `/api/posts/:id/share` | Public | Increment share count |
| GET | `/api/users/leaderboard` | Public | Top users ranked by points |
| GET | `/api/users/:username` | Public | Public user profile |
| POST | `/api/users/:id/follow` | Private | Toggle follow/unfollow |

---

## Local Development Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI (local or Atlas) and JWT_SECRET
npm run seed   # Optional: adds 5 demo users & sample posts
npm run dev    # Runs on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Keep VITE_API_URL=http://localhost:5000/api for local dev
npm run dev    # Runs on http://localhost:5173
```




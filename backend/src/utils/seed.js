/**
 * Optional Seed Script — populates realistic TaskPlanet-style demo users and posts.
 * Strictly writes ONLY to the "users" and "posts" collections.
 *
 * Usage: npm run seed
 * Safe to re-run (clears only when --reset flag is passed).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Post = require('../models/Post');

const DEMO_USERS = [
  {
    name: 'Sonkamble Prashanth',
    username: 'prashaa8o1',
    email: 'prashanth@example.com',
    password: 'password123',
    avatarColor: '#7C3AED',
    bio: 'Leaderboard climber & community contributor on SocialPlanet.',
    country: 'India',
    points: 1850,
    tier: 'Platinum',
  },
  {
    name: 'Nitish Kumar',
    username: 'nitish1ooh',
    email: 'nitish@example.com',
    password: 'password123',
    avatarColor: '#2563EB',
    bio: 'Sharing daily wins, tips & task updates.',
    country: 'India',
    points: 640,
    tier: 'Gold',
  },
  {
    name: 'Divakar Vishal',
    username: 'vishalcqvg',
    email: 'divakar@example.com',
    password: 'password123',
    avatarColor: '#EA580C',
    bio: 'Exploring full stack apps & community rewards.',
    country: 'India',
    points: 320,
    tier: 'Silver',
  },
  {
    name: 'Prashu Rayudu',
    username: 'prashuxkf3',
    email: 'prashu@example.com',
    password: 'password123',
    avatarColor: '#059669',
    bio: 'Sports lover and everyday learner.',
    country: 'India',
    points: 210,
    tier: 'Silver',
  },
  {
    name: 'Aarav Sharma',
    username: 'aarav.dev',
    email: 'aarav@example.com',
    password: 'password123',
    avatarColor: '#DB2777',
    bio: 'Full stack developer building with React, Node & MongoDB.',
    country: 'India',
    points: 980,
    tier: 'Gold',
  },
];

const runSeed = async () => {
  await connectDB();

  const shouldReset = process.argv.includes('--reset');
  if (shouldReset) {
    await Post.deleteMany({});
    await User.deleteMany({});
    console.log('Cleared existing users and posts.');
  }

  const createdUsers = [];
  for (const data of DEMO_USERS) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create(data);
    }
    createdUsers.push(user);
  }

  const existingPosts = await Post.countDocuments();
  if (existingPosts > 0 && !shouldReset) {
    console.log(`Database already has ${existingPosts} posts. Pass --reset to re-seed.`);
    await mongoose.connection.close();
    return;
  }

  const [prashanth, nitish, divakar, prashu, aarav] = createdUsers;

  const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);

  const samplePosts = [
    {
      author: prashanth._id,
      authorUsername: prashanth.username,
      authorName: prashanth.name,
      authorAvatarColor: prashanth.avatarColor,
      authorTier: prashanth.tier,
      isPromoted: true,
      category: 'achievement',
      text: '🏆 LEADERBOARD ACHIEVEMENT 🏆\n🎯 I secured rank #67 in SocialPlanet Daily Leaderboard!\n\n💪 Play now and join the competition!\n#SocialPlanet #Leaderboard #Winning',
      image:
        'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80',
      likes: [
        { user: nitish._id, username: nitish.username, name: nitish.name },
        { user: divakar._id, username: divakar.username, name: divakar.name },
        { user: aarav._id, username: aarav.username, name: aarav.name },
      ],
      comments: [
        {
          user: nitish._id,
          username: nitish.username,
          name: nitish.name,
          text: 'Huge congratulations! Keep climbing the board 🔥',
          createdAt: hoursAgo(20),
        },
        {
          user: aarav._id,
          username: aarav.username,
          name: aarav.name,
          text: 'Awesome milestone — inspiring everyone here!',
          createdAt: hoursAgo(18),
        },
      ],
      sharesCount: 4,
      createdAt: hoursAgo(23),
    },
    {
      author: prashu._id,
      authorUsername: prashu.username,
      authorName: prashu.name,
      authorAvatarColor: prashu.avatarColor,
      authorTier: prashu.tier,
      isPromoted: false,
      category: 'general',
      text: 'Evening tournament vibes with the basketball squad 🏀 Great energy on the court today!',
      image:
        'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1000&q=80',
      likes: [
        { user: prashanth._id, username: prashanth.username, name: prashanth.name },
        { user: divakar._id, username: divakar.username, name: divakar.name },
      ],
      comments: [
        {
          user: divakar._id,
          username: divakar.username,
          name: divakar.name,
          text: 'Looks like an intense match! Who won?',
          createdAt: hoursAgo(2),
        },
      ],
      sharesCount: 1,
      createdAt: hoursAgo(3),
    },
    {
      author: aarav._id,
      authorUsername: aarav.username,
      authorName: aarav.name,
      authorAvatarColor: aarav.avatarColor,
      authorTier: aarav.tier,
      isPromoted: true,
      category: 'promotion',
      text: 'Just shipped our clean MERN social feed powered by just two MongoDB collections (users & posts)! Drop your feedback below 👇\n#FullStack #React #NodeJS #MongoDB',
      image:
        'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
      likes: [
        { user: prashanth._id, username: prashanth.username, name: prashanth.name },
        { user: nitish._id, username: nitish.username, name: nitish.name },
        { user: prashu._id, username: prashu.username, name: prashu.name },
        { user: divakar._id, username: divakar.username, name: divakar.name },
      ],
      comments: [
        {
          user: prashanth._id,
          username: prashanth.username,
          name: prashanth.name,
          text: 'Super crisp UI! Instant like & comment updates feel great.',
          createdAt: hoursAgo(5),
        },
      ],
      sharesCount: 3,
      createdAt: hoursAgo(8),
    },
    {
      author: nitish._id,
      authorUsername: nitish.username,
      authorName: nitish.name,
      authorAvatarColor: nitish.avatarColor,
      authorTier: nitish.tier,
      isPromoted: false,
      category: 'general',
      text: 'Remember: Your first post of the day earns +100 bonus points, and liking + commenting on posts earns +5 pts each! 🚀 #SocialPlanet',
      image: '',
      likes: [{ user: aarav._id, username: aarav.username, name: aarav.name }],
      comments: [],
      sharesCount: 2,
      createdAt: hoursAgo(13),
    },
    {
      author: divakar._id,
      authorUsername: divakar.username,
      authorName: divakar.name,
      authorAvatarColor: divakar.avatarColor,
      authorTier: divakar.tier,
      isPromoted: false,
      category: 'general',
      text: 'Nice community vibe today! Hello friends 👋',
      image: '',
      likes: [{ user: nitish._id, username: nitish.username, name: nitish.name }],
      comments: [],
      sharesCount: 0,
      createdAt: hoursAgo(1),
    },
  ];

  for (const postData of samplePosts) {
    await Post.create(postData);
  }

  console.log(`Seeded ${createdUsers.length} users and ${samplePosts.length} posts.`);
  console.log('Demo login credentials: aarav@example.com / password123');
  await mongoose.connection.close();
};

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

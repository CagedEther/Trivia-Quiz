# Media Trivia Quiz - Supabase Setup Guide

## 🚀 Quick Start

### 1. Database Setup
1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your "quiz-simple-app" project
3. Navigate to **SQL Editor**
4. Copy and paste the contents of `scripts/setup-database.sql`
5. Click **Run** to create the database tables

### 2. Import Quiz Data
After setting up the database, run:
```bash
npm run import-quiz
```

This will import all 36 questions from `media-trivia-quiz.json` into your Supabase database.

### 3. Start the App
```bash
npm run dev -- --port 4000
```

## 🏗️ What's Been Built

### **Components Created:**
- `PlayerNameInput.tsx` - Player name entry screen
- `MediaTriviaQuiz.tsx` - Main quiz with Supabase integration
- `supabase.ts` - Supabase client configuration

### **Database Tables:**
- **`players`** - Stores player names
- **`questions`** - All 36 media trivia questions
- **`quiz_results`** - Individual question answers
- **`quiz_sessions`** - Complete quiz attempts

### **Features:**
- ✅ Player name input before starting
- ✅ Dynamic question loading from Supabase
- ✅ Real-time answer tracking
- ✅ Score calculation and storage
- ✅ Quiz session recording
- ✅ Beautiful UI with shadcn/ui components
- ✅ Responsive design
- ✅ Fallback questions if Supabase is unavailable

## 🔧 Environment Variables

Make sure your `.env.local` contains:
```bash
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

## 📊 Data Flow

1. **Player enters name** → Creates player record in `players` table
2. **Quiz loads** → Fetches questions from `questions` table
3. **Each answer** → Saves to `quiz_results` table
4. **Quiz completion** → Saves session to `quiz_sessions` table
5. **Results display** → Shows final score and percentage

## 🎯 Next Steps

- Add email collection to player management
- Implement leaderboards
- Add question categories
- Create admin panel for managing questions
- Add multiplayer features

## 🐛 Troubleshooting

If you encounter issues:
1. Check Supabase connection in browser console
2. Verify database tables were created correctly
3. Ensure RLS policies are properly set
4. Check that quiz data was imported successfully

The app includes fallback questions if Supabase is unavailable, so it will always work!


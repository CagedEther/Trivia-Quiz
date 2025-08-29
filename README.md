# Media Trivia Quiz

A real-time, interactive trivia quiz application focused on streaming media, interactive content, and digital entertainment history. Built with modern web technologies and real-time database integration.

## 🎯 What is this app?

**Media Trivia Quiz** is a comprehensive trivia game that tests knowledge about:
- Interactive streaming content (Netflix Bandersnatch, Twitch Plays Pokémon)
- Digital media milestones (first webcam, first internet radio, first live-streamed concerts)
- Sports broadcasting innovations
- Media technology breakthroughs

The app features a dual-mode system:
- **Player Mode**: Take the quiz with real-time scoring and progress tracking
- **Games Master Mode**: Admin panel for controlling quiz flow, viewing results, and managing the experience

## 🏗️ Architecture & Features

### Core Functionality
- **Real-time Quiz Engine**: Dynamic question loading with immediate feedback
- **Player Management**: Individual player tracking with persistent scores
- **Admin Controls**: Real-time quiz management (start/pause/next question)
- **Responsive Design**: Mobile-first design with beautiful animations
- **Fallback System**: Works offline with sample questions if database is unavailable

### User Experience
- **Mode Selection**: Choose between Player and Games Master roles
- **Personalized Experience**: Enter your name and track your progress
- **Real-time Feedback**: Immediate answer validation with explanations
- **Score Tracking**: Persistent scoring with percentage calculations
- **Session Management**: Complete quiz attempts are recorded and stored

## 🛠️ Technology Stack

### Frontend
- **React 18** with TypeScript for type-safe development
- **Vite** for fast development and optimized builds
- **Tailwind CSS** for utility-first styling
- **shadcn/ui** for beautiful, accessible UI components
- **React Router** for client-side navigation
- **React Query** for efficient data fetching and caching

### Backend & Database
- **Supabase** for real-time database and backend services
  - PostgreSQL database with Row Level Security (RLS)
  - Real-time subscriptions for live updates
  - Built-in authentication and authorization
  - RESTful API with automatic type generation

### Database Schema
- **`players`**: Player profiles and metadata
- **`questions`**: Quiz questions with multiple choice options
- **`quiz_results`**: Individual answer tracking
- **`quiz_sessions`**: Complete quiz attempt summaries

### Development Tools
- **ESLint** for code quality and consistency
- **TypeScript** for type safety and better developer experience
- **PostCSS** with Tailwind for optimized CSS processing

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- Supabase account and project

### Installation

1. **Clone the repository**
   ```bash
   git clone <YOUR_GIT_URL>
   cd quiz-simple
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file:
   ```bash
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

4. **Set up the database**
   - Go to your [Supabase Dashboard](https://app.supabase.com)
   - Navigate to SQL Editor
   - Run the contents of `scripts/setup-database.sql`

5. **Import quiz data**
   ```bash
   npm run import-quiz
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

## 📱 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run import-quiz` - Import quiz data to Supabase

## 🔧 Configuration

### Supabase Setup
The app requires a Supabase project with:
- PostgreSQL database
- Row Level Security (RLS) enabled
- Proper RLS policies for public read access
- API keys configured for client access

### Database Tables
All necessary tables are created automatically via the setup script:
- Players table for user management
- Questions table for quiz content
- Quiz results for answer tracking
- Quiz sessions for completion records

## 🎨 UI Components

Built with shadcn/ui components for a consistent, accessible design:
- **Cards** for quiz questions and admin panels
- **Buttons** with hover effects and loading states
- **Forms** for player input and admin authentication
- **Toast notifications** for user feedback
- **Responsive layouts** that work on all devices

## 🔒 Security Features

- **Row Level Security (RLS)** on all database tables
- **Public read access** for questions and basic data
- **Controlled write access** for quiz results and player data
- **Admin authentication** for Games Master mode

## 📊 Data Flow

1. **Player Registration**: Name input creates player record
2. **Quiz Loading**: Questions fetched from Supabase database
3. **Answer Processing**: Each answer saved with correctness tracking
4. **Score Calculation**: Real-time score updates and percentage calculation
5. **Session Recording**: Complete quiz attempt stored for analytics

## 🚀 Deployment

### Lovable Platform
- Visit [Lovable](https://lovable.dev/projects/1b975cee-3400-430f-bd8f-b6b37ce3aba4)
- Click Share → Publish for instant deployment

### Custom Domain
- Navigate to Project > Settings > Domains
- Click Connect Domain for custom URL setup

### Manual Deployment
```bash
npm run build
# Deploy the dist/ folder to your hosting provider
```

## 🔮 Future Enhancements

- **Leaderboards**: Global and personal best scores
- **Question Categories**: Filter questions by topic
- **Multiplayer Mode**: Real-time competitive play
- **Advanced Analytics**: Detailed performance insights
- **Question Management**: Admin tools for content creation
- **Email Integration**: Player notifications and results sharing

## 🐛 Troubleshooting

### Common Issues
1. **Supabase Connection**: Check environment variables and network access
2. **Database Errors**: Verify RLS policies and table structure
3. **Quiz Data**: Ensure import script completed successfully
4. **Build Issues**: Clear node_modules and reinstall dependencies

### Fallback Mode
The app includes fallback questions if Supabase is unavailable, ensuring it always works for users.

## 📄 License

This project is built with [Lovable](https://lovable.dev) - a platform for building and deploying web applications with AI assistance.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Built with ❤️ using React, TypeScript, Tailwind CSS, and Supabase**

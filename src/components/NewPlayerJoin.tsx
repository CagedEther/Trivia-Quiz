import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Users, Brain, Zap, ArrowLeft } from 'lucide-react';
import { NewQuizService, NewQuiz, NewPlayer } from '@/lib/new-quiz-service';
import { usePubNub } from '@/contexts/PubNubContext';

interface NewPlayerJoinProps {
  onJoin: (player: NewPlayer, quiz: NewQuiz) => void;
}

export const NewPlayerJoin: React.FC<NewPlayerJoinProps> = ({ onJoin, onBack }) => {
  const [playerName, setPlayerName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [activeQuiz, setActiveQuiz] = useState<NewQuiz | null>(null);
  const [existingPlayers, setExistingPlayers] = useState<NewPlayer[]>([]);
  
  // Get PubNub context
  const { connectToPubNub } = usePubNub();

  // Load active quiz and existing players
  useEffect(() => {
    loadActiveQuiz();
    loadExistingPlayers();
  }, []);

  const loadActiveQuiz = async () => {
    try {
      const quizzes = await NewQuizService.getAllQuizzes();
      const openQuiz = quizzes.find(quiz => quiz.QuizStatus === 'open');
      setActiveQuiz(openQuiz || null);
    } catch (error) {
      console.error('Error loading active quiz:', error);
    }
  };

  const loadExistingPlayers = async () => {
    try {
      const players = await NewQuizService.getAllPlayers();
      setExistingPlayers(players);
    } catch (error) {
      console.error('Error loading players:', error);
    }
  };

  const handleJoinGame = async () => {
    if (!playerName.trim()) {
      setMessage('Please enter your name');
      return;
    }

    if (!activeQuiz) {
      setMessage('No active quiz available. Please wait for an admin to start a quiz.');
      return;
    }

    setLoading(true);
    setMessage('Joining game...');

    try {
      // Join the game (create or get existing player)
      const player = await NewQuizService.joinGame(playerName.trim());
      
      if (player) {
        setMessage(`✅ Welcome ${player.PlayerName}! You're now in the game.`);
        
        // Connect to PubNub after successfully joining
        console.log('🔌 Connecting player to PubNub...');
        connectToPubNub();
        
        // Wait a moment to show success message, then proceed
        setTimeout(() => {
          onJoin(player, activeQuiz);
        }, 1000);
      } else {
        setMessage('❌ Failed to join the game. Please try again.');
      }
    } catch (error) {
      setMessage('❌ Error joining the game');
      console.error('Error joining game:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleJoinGame();
    }
  };

  if (!activeQuiz) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-slate-800">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center flex items-center justify-center gap-2">
              <Brain className="w-6 h-6 text-blue-500" />
              No Active Quiz
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <div className="text-slate-300">
              <p className="mb-4">There's no active quiz at the moment.</p>
              <p className="text-sm">Please wait for an admin to create and open a quiz.</p>
            </div>
            
            <Button onClick={loadActiveQuiz} className="w-full">
              <Zap className="w-4 h-4 mr-2" />
              Check Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-slate-800">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center flex items-center justify-center gap-2">
            <Brain className="w-6 h-6 text-blue-500" />
            Join Quiz Game
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Active Quiz Info */}
          <div className="bg-slate-700 p-3 rounded-lg">
            <div className="text-center text-white">
              <div className="text-lg font-semibold mb-1">
                Quiz #{activeQuiz.QuizID}
              </div>
              <div className="text-sm text-slate-300">
                {activeQuiz.NumQuestions} Questions
              </div>
              <Badge variant="default" className="mt-2 bg-green-600">
                <Zap className="w-3 h-3 mr-1" />
                Active & Ready
              </Badge>
            </div>
          </div>

          {/* Status Message */}
          {message && (
            <div className={`text-sm p-2 rounded ${
              message.includes('✅') ? 'text-green-600 bg-green-50' : 
              message.includes('❌') ? 'text-red-600 bg-red-50' : 
              'text-blue-600 bg-blue-50'
            }`}>
              {message}
            </div>
          )}

          {/* Player Name Input */}
          <div>
            <label className="block text-sm font-medium mb-2 text-slate-300">
              Enter your name:
            </label>
            <Input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Your name"
              maxLength={20}
              disabled={loading}
              className="w-full"
            />
          </div>

          {/* Join Button */}
          <Button 
            onClick={handleJoinGame}
            disabled={loading || !playerName.trim()}
            className="w-full"
            size="lg"
          >
            <Users className="w-4 h-4 mr-2" />
            {loading ? 'Joining...' : 'Join Quiz Game'}
          </Button>

          {/* Existing Players */}
          {existingPlayers.length > 0 && (
            <div className="mt-4">
              <div className="text-sm text-slate-400 mb-2">
                Players in game: {existingPlayers.length}
              </div>
              <div className="space-y-1">
                {existingPlayers.slice(0, 5).map((player) => (
                  <div key={player.PlayerID} className="text-xs text-slate-500 bg-slate-800 p-2 rounded">
                    {player.PlayerName}
                  </div>
                ))}
                {existingPlayers.length > 5 && (
                  <div className="text-xs text-slate-500 text-center">
                    +{existingPlayers.length - 5} more players
                  </div>
                )}
              </div>
            </div>
          )}


        </CardContent>
      </Card>
    </div>
  );
};

export default NewPlayerJoin;

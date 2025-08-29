import { useState } from "react";
import { useNavigate } from "react-router-dom";
import NewPlayerJoin from "@/components/NewPlayerJoin";
import NewQuizPlayer from "@/components/NewQuizPlayer";

import { Button } from "@/components/ui/button";
import { Brain, Crown } from "lucide-react";
import { NewQuiz, NewPlayer } from "@/lib/new-quiz-service";

type AppState = "mode-selection" | "new-player-join" | "new-quiz-player";

const Index = () => {
  const [appState, setAppState] = useState<AppState>("mode-selection");
  const [playerName, setPlayerName] = useState("");
  const [currentPlayer, setCurrentPlayer] = useState<NewPlayer | null>(null);
  const [currentQuiz, setCurrentQuiz] = useState<NewQuiz | null>(null);

  const handleNewPlayerJoin = (player: NewPlayer, quiz: NewQuiz) => {
    setCurrentPlayer(player);
    setCurrentQuiz(quiz);
    setPlayerName(player.PlayerName);
    // Go to the new quiz player mode
    setAppState("new-quiz-player");
  };

  const handleRestart = () => {
    setAppState("mode-selection");
    setPlayerName("");
    setCurrentPlayer(null);
    setCurrentQuiz(null);
  };

  const navigate = useNavigate();

  const handleAdminMode = () => {
    navigate("/admin");
  };

  const handlePlayerMode = () => {
    setAppState("new-player-join");
  };



  if (appState === "mode-selection") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="quiz-card max-w-md w-full animate-bounce-in text-center">
          <div className="mb-8">
            <Brain className="w-16 h-16 mx-auto mb-4 text-foreground" />
            <h1 className="quiz-title mb-2">MEDIA TRIVIA QUIZ</h1>
            <p className="quiz-subtitle">Choose your role to begin</p>
          </div>
          
          <div className="space-y-4">
            <Button 
              onClick={handlePlayerMode}
              className="quiz-button w-full"
              size="lg"
            >
              <Brain className="w-5 h-5 mr-2" />
              JOIN AS PLAYER
            </Button>
            
            <Button 
              onClick={handleAdminMode}
              className="w-full bg-yellow-600 hover:bg-yellow-700"
              size="lg"
            >
              <Crown className="w-5 h-5 mr-2" />
              GAMES MASTER
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (appState === "new-player-join") {
    return (
      <NewPlayerJoin 
        onJoin={handleNewPlayerJoin}
      />
    );
  }

  if (appState === "new-quiz-player" && currentPlayer && currentQuiz) {
    return (
      <NewQuizPlayer 
        player={currentPlayer}
        quiz={currentQuiz}
        onRestart={handleRestart}
      />
    );
  }

  return null;
};

export default Index;

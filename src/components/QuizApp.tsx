import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Brain, Trophy, RotateCcw, X } from "lucide-react";

interface Question {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
}

const sampleQuestions: Question[] = [
  {
    id: 1,
    question: "What is the capital of France?",
    options: ["London", "Berlin", "Paris", "Madrid"],
    correctAnswer: 2,
  },
  {
    id: 2,
    question: "Which planet is known as the Red Planet?",
    options: ["Venus", "Mars", "Jupiter", "Saturn"],
    correctAnswer: 1,
  },
  {
    id: 3,
    question: "What is 2 + 2?",
    options: ["3", "4", "5", "6"],
    correctAnswer: 1,
  },
  {
    id: 4,
    question: "Who painted the Mona Lisa?",
    options: ["Van Gogh", "Picasso", "Da Vinci", "Monet"],
    correctAnswer: 2,
  },
  {
    id: 5,
    question: "What is the largest ocean on Earth?",
    options: ["Atlantic", "Pacific", "Indian", "Arctic"],
    correctAnswer: 1,
  },
];

type GameState = "start" | "playing" | "finished";

const QuizApp = () => {
  const [gameState, setGameState] = useState<GameState>("start");
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);

  const startQuiz = () => {
    setGameState("playing");
    setCurrentQuestion(0);
    setScore(0);
    setSelectedAnswer(null);
    setShowResult(false);
  };

  const selectAnswer = (answerIndex: number) => {
    if (selectedAnswer !== null) return;
    
    setSelectedAnswer(answerIndex);
    setShowResult(true);
    
    if (answerIndex === sampleQuestions[currentQuestion].correctAnswer) {
      setScore(score + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < sampleQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setGameState("finished");
    }
  };

  const restartQuiz = () => {
    setGameState("start");
    setCurrentQuestion(0);
    setScore(0);
    setSelectedAnswer(null);
    setShowResult(false);
  };

  const getScoreMessage = () => {
    const percentage = (score / sampleQuestions.length) * 100;
    if (percentage >= 80) return { message: "AMAZING!", emoji: "🎉" };
    if (percentage >= 60) return { message: "GREAT!", emoji: "🎊" };
    if (percentage >= 40) return { message: "GOOD JOB!", emoji: "👏" };
    return { message: "Oh no! YOU LOST!", emoji: "😅" };
  };

  const renderStartScreen = () => (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="quiz-card max-w-md w-full animate-bounce-in text-center">
        <div className="mb-8">
          <Brain className="w-16 h-16 mx-auto mb-4 text-foreground" />
          <h1 className="quiz-title mb-2">QUIZ</h1>
          <p className="quiz-subtitle">Test your knowledge!</p>
        </div>
        
        <div className="space-y-4 mb-8">
          <div className="text-lg font-semibold text-foreground/80">
            Are you ready for the challenge?
          </div>
          <div className="text-base text-foreground/60">
            {sampleQuestions.length} questions waiting for you!
          </div>
        </div>

        <Button 
          onClick={startQuiz}
          className="quiz-button w-full"
          size="lg"
        >
          START
        </Button>
      </div>
    </div>
  );

  const renderQuizScreen = () => {
    const question = sampleQuestions[currentQuestion];
    const isCorrect = selectedAnswer === question.correctAnswer;
    
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="quiz-card max-w-md w-full animate-slide-up">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <div className="text-sm font-semibold text-foreground/60">
                Question {currentQuestion + 1} of {sampleQuestions.length}
              </div>
              <div className="text-sm font-semibold text-foreground/60">
                Score: {score}
              </div>
            </div>
            
            <div className="w-full bg-muted rounded-full h-2 mb-6">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-500"
                style={{ width: `${((currentQuestion + 1) / sampleQuestions.length) * 100}%` }}
              />
            </div>
          </div>

          <h2 className="text-xl font-bold text-foreground mb-6 text-center">
            {question.question}
          </h2>

          <div className="space-y-3 mb-6">
            {question.options.map((option, index) => (
              <Button
                key={index}
                onClick={() => selectAnswer(index)}
                className={`quiz-button w-full justify-start transition-all duration-300 ${
                  selectedAnswer !== null
                    ? selectedAnswer === index
                      ? index === question.correctAnswer
                        ? "bg-success text-success-foreground"
                        : "bg-destructive text-destructive-foreground"
                      : index === question.correctAnswer
                        ? "bg-success text-success-foreground"
                        : "opacity-50"
                    : ""
                }`}
                disabled={selectedAnswer !== null}
                variant="secondary"
              >
                {option}
              </Button>
            ))}
          </div>

          {showResult && (
            <div className="text-center animate-bounce-in">
              <div className={`text-2xl font-bold mb-4 ${
                isCorrect ? "text-success" : "text-destructive"
              }`}>
                {isCorrect ? "Correct! 🎉" : "Wrong! 😔"}
              </div>
              
              <Button 
                onClick={nextQuestion}
                className="quiz-button"
                size="lg"
              >
                {currentQuestion < sampleQuestions.length - 1 ? "NEXT" : "FINISH"}
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderFinishScreen = () => {
    const { message, emoji } = getScoreMessage();
    const isWin = score >= sampleQuestions.length * 0.6;
    
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="quiz-card max-w-md w-full animate-celebration text-center">
          <div className="mb-8">
            {isWin ? (
              <Trophy className="w-16 h-16 mx-auto mb-4 text-quiz-yellow-bright" />
            ) : (
              <X className="w-16 h-16 mx-auto mb-4 text-destructive" />
            )}
            
            <h1 className="quiz-title mb-2">{message}</h1>
            <div className="text-6xl mb-4">{emoji}</div>
            <p className="quiz-subtitle">
              You scored {score} out of {sampleQuestions.length}!
            </p>
          </div>

          <div className="mb-8">
            <div className="text-4xl font-bold text-foreground mb-2">
              {Math.round((score / sampleQuestions.length) * 100)}%
            </div>
            <div className="w-full bg-muted rounded-full h-4">
              <div 
                className={`h-4 rounded-full transition-all duration-1000 ${
                  isWin ? "bg-success" : "bg-destructive"
                }`}
                style={{ width: `${(score / sampleQuestions.length) * 100}%` }}
              />
            </div>
          </div>

          <Button 
            onClick={restartQuiz}
            className="quiz-button w-full"
            size="lg"
          >
            <RotateCcw className="w-5 h-5 mr-2" />
            TRY AGAIN
          </Button>
        </div>
      </div>
    );
  };

  switch (gameState) {
    case "start":
      return renderStartScreen();
    case "playing":
      return renderQuizScreen();
    case "finished":
      return renderFinishScreen();
    default:
      return null;
  }
};

export default QuizApp;
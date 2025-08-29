import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import { 
  Brain, 
  Trophy, 
  RotateCcw, 
  X, 
  Loader2, 
  Clock,
  Send,
  CheckCircle,
  XCircle,
  Users
} from 'lucide-react';
import { NewQuizService, NewQuiz, NewQuestion, NewPlayer } from '@/lib/new-quiz-service';
import { supabase } from '@/lib/supabase';
import { usePubNub } from '@/contexts/PubNubContext';

interface NewQuizPlayerProps {
  player: NewPlayer;
  quiz: NewQuiz;
  onRestart: () => void;
}

type GameState = "waiting" | "playing" | "answered" | "finished";

const NewQuizPlayer = ({ player, quiz, onRestart }: NewQuizPlayerProps) => {
  const { publishMessage, isConnected, subscribeToChannel, unsubscribeFromChannel, messages } = usePubNub();
  const [gameState, setGameState] = useState<GameState>("waiting");
  const [selectedAnswer, setSelectedAnswer] = useState<'Option0' | 'Option1' | 'Option2' | ''>('');
  const [hasAnswered, setHasAnswered] = useState(false);
  const [submittedAnswer, setSubmittedAnswer] = useState<string>('');
  const [score, setScore] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<NewQuestion | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answerCorrectness, setAnswerCorrectness] = useState<boolean | null>(null);
  const [answerExplanation, setAnswerExplanation] = useState<string>('');
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  // NEW: Track which questions have been answered to prevent duplicates
  const [answeredQuestions, setAnsweredQuestions] = useState<Set<number>>(new Set());

  // Load quiz questions once when component mounts
  useEffect(() => {
    loadQuizQuestions();
  }, [quiz.QuizID]);

  // Subscribe to PubNub channels for real-time question updates
  useEffect(() => {
    if (isConnected) {
      console.log('🔌 Player subscribing to question channel...');
      subscribeToChannel('question');
      
      return () => {
        console.log('🔌 Player unsubscribing from question channel...');
        unsubscribeFromChannel('question');
      };
    }
  }, [isConnected, subscribeToChannel, unsubscribeFromChannel]);

  // Handle incoming PubNub messages for new questions
  useEffect(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      
      // Handle START_QUESTION messages from admin
      if (lastMessage.message?.type === 'START_QUESTION') {
        const { quizId, questionId } = lastMessage.message;
        
        // Only handle messages for our quiz
        if (quizId === quiz.QuizID) {
          console.log('📡 Player received new question via PubNub:', questionId);
          
          // Check if this is actually a new question we don't have yet
          const existingQuestion = quizQuestions.find(q => q.question.QuestionID === questionId);
          if (!existingQuestion) {
            console.log('📡 Loading new question from database:', questionId);
            // Only reload if this is truly a new question
            loadQuizQuestions();
          } else {
            console.log('📡 Question already exists, no reload needed:', questionId);
          }
        }
      }
    }
  }, [messages, quiz.QuizID, quizQuestions]);

  // Check for existing answers when quiz questions are loaded
  useEffect(() => {
    if (quizQuestions.length > 0) {
      checkExistingAnswers();
    }
  }, [quizQuestions]);

  const checkExistingAnswers = async () => {
    try {
      // Get all answers for this player in this quiz
      const { data: existingAnswers, error } = await supabase
        .from('_New_QuizALog')
        .select('QLogID')
        .eq('Quiz', quiz.QuizID)
        .eq('PlayerID', player.PlayerID);

      if (error) {
        console.error('Error checking existing answers:', error);
        return;
      }

      // Mark these questions as already answered
      const answeredQLogIds = new Set(existingAnswers?.map(a => a.QLogID as number) || []);
      setAnsweredQuestions(answeredQLogIds);

      // Find the next unanswered question
      let nextUnansweredIndex = 0;
      for (let i = 0; i < quizQuestions.length; i++) {
        if (!answeredQLogIds.has(quizQuestions[i].QLogID)) {
          nextUnansweredIndex = i;
          break;
        }
      }

      // Update current question index and question
      if (nextUnansweredIndex < quizQuestions.length) {
        setCurrentQuestionIndex(nextUnansweredIndex);
        setCurrentQuestion(quizQuestions[nextUnansweredIndex].question);
        setGameState("playing");
      } else {
        // All questions answered
        setGameState("finished");
      }
    } catch (error) {
      console.error('Error checking existing answers:', error);
    }
  };

  const loadQuizQuestions = async () => {
    try {
      const questions = await NewQuizService.getQuizQuestions(quiz.QuizID);
      setQuizQuestions(questions);
      
      // If we have questions and we're waiting, start playing
      if (questions.length > 0 && gameState === "waiting") {
        setGameState("playing");
        setCurrentQuestionIndex(0);
        setCurrentQuestion(questions[0].question);
      }
      
      // FIXED: Only update current question if we haven't answered it yet
      // and we're not in the middle of answering a different question
      if (currentQuestionIndex < questions.length && !hasAnswered) {
        const targetQuestion = questions[currentQuestionIndex];
        // Only update if this is a different question than what we're currently showing
        if (!currentQuestion || currentQuestion.QuestionID !== targetQuestion.question.QuestionID) {
          setCurrentQuestion(targetQuestion.question);
        }
      }
    } catch (error) {
      console.error('Error loading quiz questions:', error);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!selectedAnswer || !currentQuestion || hasAnswered || !quizQuestions[currentQuestionIndex]) return;

    // NEW: Check if we've already answered this specific question
    const currentQLogId = quizQuestions[currentQuestionIndex].QLogID;
    if (answeredQuestions.has(currentQLogId)) {
      setMessage('❌ You have already answered this question!');
      return;
    }

    setLoading(true);
    setMessage('Submitting answer...');

    try {
      const qLog = quizQuestions[currentQuestionIndex];
      
      // Submit answer using the new service
      const result = await NewQuizService.submitAnswer(
        quiz.QuizID,
        qLog.QLogID,
        player.PlayerID,
        selectedAnswer
      );

      if (result) {
        // NEW: Mark this question as answered to prevent duplicates
        setAnsweredQuestions(prev => new Set(prev).add(currentQLogId));
        
        setHasAnswered(true);
        setSubmittedAnswer(selectedAnswer);
        setAnswerCorrectness(result.isCorrect);
        setAnswerExplanation(result.explanation || '');
        setGameState("answered");

        if (result.isCorrect) {
          setScore(prev => prev + 1);
          setMessage('✅ Correct answer!');
        } else {
          setMessage('❌ Incorrect answer.');
        }

        // PHASE 2: Send PubNub message to admin for fastest answer tracking
        if (publishMessage) {
          const answerMessage = {
            type: 'ANSWER_SUBMITTED',
            quizId: quiz.QuizID,
            questionId: qLog.QLogID,
            playerId: player.PlayerID,
            playerName: player.PlayerName,
            selectedAnswer: selectedAnswer,
            isCorrect: result.isCorrect,
            timestamp: Date.now(),
            playerSubmittedAt: new Date().toISOString()
          };
          
          try {
            await publishMessage('answer', answerMessage);
            console.log('📡 Published answer to admin via answer channel');
          } catch (error) {
            console.error('Failed to publish answer to PubNub:', error);
          }
        }
      } else {
        setMessage('❌ Failed to submit answer. Please try again.');
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      setMessage('❌ Error submitting answer.');
    } finally {
      setLoading(false);
    }
  };

  const handleNextQuestion = () => {
    const nextIndex = currentQuestionIndex + 1;
    
    if (nextIndex < quizQuestions.length) {
      // Find the next unanswered question
      let nextUnansweredIndex = nextIndex;
      while (nextUnansweredIndex < quizQuestions.length && 
             answeredQuestions.has(quizQuestions[nextUnansweredIndex].QLogID)) {
        nextUnansweredIndex++;
      }
      
      if (nextUnansweredIndex < quizQuestions.length) {
        setCurrentQuestionIndex(nextUnansweredIndex);
        setCurrentQuestion(quizQuestions[nextUnansweredIndex].question);
        setSelectedAnswer('');
        setHasAnswered(false);
        setSubmittedAnswer('');
        setAnswerCorrectness(null);
        setAnswerExplanation('');
        setGameState("playing");
        setMessage('');
      } else {
        // All remaining questions are answered
        setGameState("finished");
      }
    } else {
      // Quiz is finished
      setGameState("finished");
    }
  };

  const getScoreMessage = () => {
    if (quizQuestions.length === 0) return { message: "QUIZ COMPLETE!", icon: Trophy, color: "text-blue-500" };
    
    const percentage = (score / quizQuestions.length) * 100;
    if (percentage >= 80) return { message: "AMAZING!", icon: Trophy, color: "text-green-500" };
    if (percentage >= 60) return { message: "GREAT!", icon: Trophy, color: "text-blue-500" };
    if (percentage >= 40) return { message: "GOOD JOB!", icon: Trophy, color: "text-yellow-500" };
    return { message: "KEEP TRYING!", icon: X, color: "text-red-500" };
  };

  // NEW: Calculate score from answered questions
  const calculateScore = () => {
    let correctAnswers = 0;
    let totalAnswered = 0;
    
    quizQuestions.forEach((qLog) => {
      if (answeredQuestions.has(qLog.QLogID)) {
        totalAnswered++;
        // Check if this answer was correct by looking at the answer log
        // For now, we'll use the score state which gets updated when answers are submitted
      }
    });
    
    return { correctAnswers: score, totalAnswered };
  };

  if (gameState === "waiting") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-slate-800">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-center">
              <Brain className="w-6 h-6 text-blue-500" />
              Waiting for Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Badge variant="outline">
                Player: {player.PlayerName}
              </Badge>
              <Badge variant="default">
                Quiz #{quiz.QuizID}
              </Badge>
            </div>
            
            <Loader2 className="w-12 h-12 mx-auto mb-4 text-blue-500 animate-spin" />
            <h2 className="text-xl font-bold mb-2">Waiting for Admin</h2>
            <p className="text-gray-600">
              The admin hasn't sent any questions yet. 
              Please wait for the quiz to begin.
            </p>
            
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
              <p className="text-blue-800 text-sm">
                Target: {quiz.NumQuestions} questions
              </p>
              <p className="text-blue-800 text-sm">
                Status: <code className="bg-blue-100 px-1 rounded">Waiting</code>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (gameState === "playing" || gameState === "answered") {
    if (!currentQuestion) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-slate-800">
          <Card className="w-full max-w-md">
            <CardContent className="text-center py-8">
              <Loader2 className="w-12 h-12 mx-auto mb-4 text-blue-500 animate-spin" />
              <p>Loading question...</p>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-slate-800">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-6 h-6 text-blue-500" />
                New Quiz Game
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="default" className="bg-green-600">
                  <Users className="w-3 h-3 mr-1" />
                  Live
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Progress */}
            <div className="flex justify-between items-center text-sm text-gray-600">
              <span>Question {currentQuestionIndex + 1} of {quizQuestions.length}</span>
              <span>Score: {score}</span>
            </div>

            {/* NEW: Progress with answered questions */}
            <div className="text-center text-sm text-gray-500 mb-2">
              <span>Answered: {answeredQuestions.size} / {quizQuestions.length} questions</span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentQuestionIndex + 1) / quizQuestions.length) * 100}%` }}
              ></div>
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

            {/* Question */}
            <div>
              <h2 className="text-xl font-bold mb-4 text-center">
                {currentQuestion.Question}
              </h2>

              {/* NEW: Show if question already answered (but not just answered in this session) */}
              {answeredQuestions.has(quizQuestions[currentQuestionIndex]?.QLogID) && !hasAnswered && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-center">
                  <p className="text-yellow-800 text-sm">
                    ⚠️ You have already answered this question. 
                    {currentQuestionIndex < quizQuestions.length - 1 ? ' Use "Next Question" to continue.' : ' This was the last question!'}
                  </p>
                </div>
              )}

              <RadioGroup
                value={selectedAnswer}
                onValueChange={(value) => setSelectedAnswer(value as 'Option0' | 'Option1' | 'Option2')}
                disabled={hasAnswered || answeredQuestions.has(quizQuestions[currentQuestionIndex]?.QLogID)}
                className="space-y-3"
              >
                <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                  <RadioGroupItem value="Option0" id="option-0" />
                  <Label htmlFor="option-0" className="cursor-pointer flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">A</Badge>
                      <span>{currentQuestion.Option0}</span>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                  <RadioGroupItem value="Option1" id="option-1" />
                  <Label htmlFor="option-1" className="cursor-pointer flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">B</Badge>
                      <span>{currentQuestion.Option1}</span>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                  <RadioGroupItem value="Option2" id="option-2" />
                  <Label htmlFor="option-2" className="cursor-pointer flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">C</Badge>
                      <span>{currentQuestion.Option2}</span>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Submit Button or Status */}
            {!hasAnswered && !answeredQuestions.has(quizQuestions[currentQuestionIndex]?.QLogID) ? (
              <Button 
                onClick={handleSubmitAnswer} 
                disabled={!selectedAnswer || loading}
                className="w-full"
                size="lg"
              >
                <Send className="w-4 h-4 mr-2" />
                {loading ? 'Submitting...' : 'Submit Answer'}
              </Button>
            ) : answeredQuestions.has(quizQuestions[currentQuestionIndex]?.QLogID) && !hasAnswered ? (
              // Show message for previously answered question (not just answered)
              <div className="text-center p-4 border rounded-lg bg-gray-50 border-gray-200">
                <p className="text-gray-600 mb-2">
                  ✅ Question already answered
                </p>
                {currentQuestionIndex < quizQuestions.length - 1 ? (
                  <Button 
                    onClick={handleNextQuestion}
                    className="mt-3 w-full"
                    variant="outline"
                  >
                    Next Question
                  </Button>
                ) : (
                  <p className="text-gray-600 text-sm mt-2">
                    This was the last question!
                  </p>
                )}
              </div>
            ) : (
              <div className={`text-center p-4 border rounded-lg ${
                answerCorrectness 
                  ? 'bg-green-50 border-green-200' : 
                  'bg-red-50 border-red-200'
              }`}>
                <div className={`flex items-center justify-center gap-2 font-medium mb-2 ${
                  answerCorrectness ? 'text-green-800' : 'text-red-800'
                }`}>
                  {answerCorrectness ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  Answer Submitted: {selectedAnswer === 'Option0' ? 'A' : selectedAnswer === 'Option1' ? 'B' : 'C'}
                </div>
                <p className={`text-sm mb-2 ${
                  answerCorrectness ? 'text-green-600' : 'text-red-600'
                }`}>
                  {answerCorrectness ? 'Correct!' : 'Incorrect!'}
                </p>
                
                {answerExplanation && (
                  <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
                    <p className="text-sm text-blue-800">
                      <strong>Explanation:</strong> {answerExplanation}
                    </p>
                  </div>
                )}

                {currentQuestionIndex < quizQuestions.length - 1 ? (
                  <Button 
                    onClick={handleNextQuestion}
                    className="mt-3 w-full"
                    variant="outline"
                  >
                    Next Question
                  </Button>
                ) : (
                  <p className="text-gray-600 text-sm mt-2">
                    This was the last question!
                  </p>
                )}
              </div>
            )}

            {/* Player Info */}
            <div className="text-center text-sm text-gray-500">
              Player: {player.PlayerName} | Quiz: #{quiz.QuizID}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (gameState === "finished") {
    const { message: scoreMessage, icon: Icon, color } = getScoreMessage();
    
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-slate-800">
        <Card className="w-full max-w-md">
          <CardContent className="text-center py-8">
            <Icon className={`w-16 h-16 mx-auto mb-4 ${color}`} />
            
            <h1 className="text-2xl font-bold mb-2">{scoreMessage}</h1>
            <p className="text-gray-600 mb-6">
              You scored {score} out of {quizQuestions.length}!
            </p>

            <div className="mb-6">
              <div className="text-3xl font-bold mb-2">
                {quizQuestions.length > 0 ? Math.round((score / quizQuestions.length) * 100) : 0}%
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className={`h-3 rounded-full transition-all duration-1000 ${
                    score >= quizQuestions.length * 0.6 ? "bg-green-500" : "bg-red-500"
                  }`}
                  style={{ width: `${quizQuestions.length > 0 ? (score / quizQuestions.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            <Button 
              onClick={onRestart}
              className="w-full"
              size="lg"
            >
              <RotateCcw className="w-5 h-5 mr-2" />
              PLAY AGAIN
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
};

export default NewQuizPlayer;

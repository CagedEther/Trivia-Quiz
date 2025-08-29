import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import { NewQuizService, NewQuiz, NewQuestion, NewPlayer } from '@/lib/new-quiz-service';
import { usePubNub } from '@/contexts/PubNubContext';
import { pubnubLogger } from '@/lib/pubnub-logger';

interface NewQuizAdminPanelProps {
  // No props needed for now
}

export const NewQuizAdminPanel: React.FC<NewQuizAdminPanelProps> = () => {
  const [currentQuiz, setCurrentQuiz] = useState<NewQuiz | null>(null);
  const [quizzes, setQuizzes] = useState<NewQuiz[]>([]);
  const [players, setPlayers] = useState<NewPlayer[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<NewQuestion | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [quizResults, setQuizResults] = useState<any[]>([]);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [playersExpanded, setPlayersExpanded] = useState(false);
  const [existingQuizzesExpanded, setExistingQuizzesExpanded] = useState(false);
  
  // PubNub integration
  const { publishMessage, isConnected, subscribeToChannel, unsubscribeFromChannel, messages, connectToPubNub } = usePubNub();
  
  // PubNub message logging
  const [pubnubLogs, setPubnubLogs] = useState<Array<{
    timestamp: Date;
    channel: string;
    message: any;
    type: 'sent' | 'received';
  }>>([]);

  // Track processed messages to prevent duplicates
  const [processedMessageIds, setProcessedMessageIds] = useState<Set<string>>(new Set());

  // Auto-connect to PubNub when component mounts
  useEffect(() => {
    console.log('🔌 NewQuizAdminPanel: Auto-connecting to PubNub...');
    connectToPubNub();
  }, [connectToPubNub]);

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        console.log('🔄 Loading initial data...');
        console.log('🔄 Loading quizzes...');
        await loadQuizzes();
        console.log('🔄 Loading players...');
        await loadPlayers();
        console.log('✅ Initial data loaded successfully');
      } catch (error) {
        console.error('❌ Error loading initial data:', error);
        setMessage('❌ Error loading initial data');
      }
    };
    
    loadInitialData();
  }, []);
  
  // Subscribe to PubNub channels for real-time communication
  useEffect(() => {
    if (isConnected) {
      console.log('📡 Admin subscribing to PubNub channels: question, answer');
      
      // Subscribe to question channel to monitor questions being sent
      subscribeToChannel('question');
      
      // Subscribe to answer channel to see when players answer
      subscribeToChannel('answer');
      
      return () => {
        console.log('📡 Admin unsubscribing from PubNub channels');
        unsubscribeFromChannel('question');
        unsubscribeFromChannel('answer');
      };
    }
  }, [isConnected, subscribeToChannel, unsubscribeFromChannel]);

  // Handle incoming PubNub messages with deduplication
  useEffect(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      
      // Handle ANSWER_SUBMITTED messages from players
      if (lastMessage.message?.type === 'ANSWER_SUBMITTED') {
        const { playerName, isCorrect, questionId, quizId, playerId, timestamp } = lastMessage.message;
        
        // Create unique message ID to prevent duplicate processing
        const messageId = `${quizId}-${questionId}-${playerId}-${timestamp}`;
        
        // Skip if we've already processed this exact message
        if (processedMessageIds.has(messageId)) {
          console.log('🔄 Skipping duplicate message:', messageId);
          return;
        }
        
        // Mark message as processed
        setProcessedMessageIds(prev => new Set(prev).add(messageId));
        
        // Record the answer in the database
        if (quizId && questionId && playerId !== undefined) {
          // Use an async function to handle the database operation
          const handleAnswerSubmission = async () => {
            try {
              console.log('🎯 Processing new answer submission:', messageId);
              const result = await NewQuizService.recordAnswerByAdmin(
                quizId,
                questionId,
                playerId,
                isCorrect,
                timestamp || Date.now()
              );
              
              if (result) {
                // Check if this was the fastest answer
                if (isCorrect && result.IsFastest) {
                  setMessage(`🏆 ${playerName} got the fastest correct answer! Question ID: ${questionId}`);
                } else if (isCorrect) {
                  setMessage(`✅ ${playerName} answered correctly! Question ID: ${questionId}`);
                } else {
                  setMessage(`❌ ${playerName} answered incorrectly. Question ID: ${questionId}`);
                }
              }
            } catch (error) {
              console.error('Error recording answer:', error);
              setMessage(`❌ Error recording ${playerName}'s answer: ${error}`);
            }
          };
          
          // Call the async function
          handleAnswerSubmission();
        }
      }
    }
  }, [messages, processedMessageIds]);

  // Log PubNub messages
  const logPubNubMessage = (channel: string, message: any, type: 'sent' | 'received') => {
    const logEntry = {
      timestamp: new Date(),
      channel,
      message,
      type
    };
    setPubnubLogs(prev => [logEntry, ...prev.slice(0, 49)]); // Keep last 50 logs
    
    // Also log to console
    console.log(`📡 PubNub ${type.toUpperCase()}:`, {
      timestamp: logEntry.timestamp.toISOString(),
      channel,
      message: logEntry.message
    });
  };

  const loadQuizzes = async () => {
    try {
      console.log('🔄 Calling NewQuizService.getAllQuizzes()...');
      const fetchedQuizzes = await NewQuizService.getAllQuizzes();
      console.log('📊 Quizzes loaded:', fetchedQuizzes);
      setQuizzes(fetchedQuizzes);
    } catch (error) {
      console.error('❌ Error loading quizzes:', error);
      setMessage('❌ Error loading quizzes');
    }
  };

  const loadPlayers = async () => {
    try {
      console.log('🔄 Calling NewQuizService.getAllPlayers()...');
      const fetchedPlayers = await NewQuizService.getAllPlayers();
      console.log('👥 Players loaded:', fetchedPlayers);
      setPlayers(fetchedPlayers);
    } catch (error) {
      console.error('❌ Error loading players:', error);
      setMessage('❌ Error loading players');
    }
  };

  const loadQuizQuestions = async (quizId: number) => {
    try {
      const questions = await NewQuizService.getQuizQuestions(quizId);
      setQuizQuestions(questions);
    } catch (error) {
      console.error('Error loading quiz questions:', error);
    }
  };

  const loadQuizResults = async (quizId: number) => {
    try {
      const results = await NewQuizService.getQuizResults(quizId);
      setQuizResults(results);
    } catch (error) {
      console.error('Error loading quiz results:', error);
    }
  };

  // Step 1: Admin creates a new quiz
  const handleCreateQuiz = async () => {
    setLoading(true);
    setMessage('Creating quiz...');

    try {
      const newQuiz = await NewQuizService.createQuiz({
        title: 'Quiz with 5 Questions',
        created_by: 'Admin',
        num_questions: 5
      });

      if (newQuiz) {
        setCurrentQuiz(newQuiz);
        setMessage(`✅ Quiz created successfully and opened! Quiz ID: ${newQuiz.QuizID} (5 questions)`);
        await loadQuizzes();
      } else {
        setMessage('❌ Failed to create quiz');
      }
    } catch (error) {
      setMessage('❌ Error creating quiz');
      console.error('Error creating quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Admin opens the quiz for players
  const handleOpenQuiz = async (quizId: number) => {
    setLoading(true);
    setMessage('Opening quiz...');

    try {
      const success = await NewQuizService.updateQuizStatus(quizId, 'open');
      if (success) {
        setMessage(`✅ Quiz ${quizId} is now open for players!`);
        await loadQuizzes();
        
        // Set as current quiz if not already set
        if (!currentQuiz || currentQuiz.QuizID !== quizId) {
          const quiz = await NewQuizService.getQuiz(quizId);
          setCurrentQuiz(quiz);
        }
      } else {
        setMessage('❌ Failed to open quiz');
      }
    } catch (error) {
      setMessage('❌ Error opening quiz');
      console.error('Error opening quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  // Reset quiz function - clears all existing questions
  const handleResetQuiz = async () => {
    if (!currentQuiz) {
      setMessage('Please select a quiz first');
      return;
    }

    if (!confirm('Are you sure you want to reset this quiz? This will remove all existing questions and start fresh.')) {
      return;
    }

    setLoading(true);
    setMessage('Resetting quiz...');

    try {
      const success = await NewQuizService.clearQuizQuestions(currentQuiz.QuizID);
      
      if (success) {
        setMessage('✅ Quiz reset successfully! All previous questions cleared.');
        
        // Clear the local quiz questions state
        setQuizQuestions([]);
        
        // Update quiz question count
        const updatedQuiz = await NewQuizService.getQuiz(currentQuiz.QuizID);
        if (updatedQuiz) {
          setCurrentQuiz(updatedQuiz);
        }
      } else {
        setMessage('❌ Failed to reset quiz');
      }
    } catch (error) {
      setMessage('❌ Error resetting quiz');
      console.error('Error resetting quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Admin sends first question
  const handleSendQuestion = async () => {
    if (!currentQuiz) {
      setMessage('Please select a quiz first');
      return;
    }

    setLoading(true);
    setMessage('Getting random question...');

    try {
      // Get a random question from the question bank
      const randomQuestion = await NewQuizService.getRandomQuestion();
      
      if (!randomQuestion) {
        setMessage('❌ No questions available in the question bank');
        setLoading(false);
        return;
      }

      // Add the question to the quiz
      const qLog = await NewQuizService.addQuestionToQuiz(currentQuiz.QuizID, randomQuestion.QuestionID);
      
      if (qLog) {
        setCurrentQuestion(randomQuestion);
        setMessage(`✅ Question sent! Question ID: ${randomQuestion.QuestionID}`);
        
        // Broadcast question to all players via PubNub
        if (isConnected) {
          const pubnubMessage = {
            type: 'START_QUESTION',
            quizId: currentQuiz.QuizID,
            questionId: randomQuestion.QuestionID,
            question: randomQuestion.Question,
            options: {
              A: randomQuestion.Option0,
              B: randomQuestion.Option1,
              C: randomQuestion.Option2
            },
            timestamp: Date.now(),
            message: `🎯 Question ${(currentQuiz.NumQuestions || 0) + 1} is now active! All players, please answer this question.`
          };
          
          const channel = 'question'; // Simplified: single question channel
          
          try {
            await publishMessage(channel, pubnubMessage);
            logPubNubMessage(channel, pubnubMessage, 'sent');
            
            // Extract quiz ID from channel for logging
            const quizId = currentQuiz.QuizID;
            pubnubLogger.logSent(channel, pubnubMessage, 'admin', quizId);
            
            setMessage(`✅ Question ${(currentQuiz.NumQuestions || 0) + 1} started! All players are now synchronized on this question via PubNub`);
          } catch (error) {
            console.error('Failed to broadcast question via PubNub:', error);
            setMessage(`✅ Question sent! Question ID: ${randomQuestion.QuestionID} - PubNub broadcast failed`);
          }
        } else {
          setMessage(`✅ Question sent! Question ID: ${randomQuestion.QuestionID} - PubNub not connected`);
        }
        
        // Load updated quiz questions
        await loadQuizQuestions(currentQuiz.QuizID);
        
        // Update quiz question count
        const updatedQuiz = await NewQuizService.getQuiz(currentQuiz.QuizID);
        if (updatedQuiz) {
          setCurrentQuiz(updatedQuiz);
        }
      } else {
        setMessage('❌ Failed to send question');
      }
    } catch (error) {
      setMessage('❌ Error sending question');
      console.error('Error sending question:', error);
    } finally {
      setLoading(false);
    }
  };

  // Close quiz
  const handleCloseQuiz = async (quizId: number) => {
    setLoading(true);
    setMessage('Closing quiz...');

    try {
      const success = await NewQuizService.updateQuizStatus(quizId, 'closed');
      if (success) {
        setMessage(`✅ Quiz ${quizId} is now closed`);
        await loadQuizzes();
      } else {
        setMessage('❌ Failed to close quiz');
      }
    } catch (error) {
      setMessage('❌ Error closing quiz');
      console.error('Error closing quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  // Select existing quiz
  const handleSelectQuiz = async (quiz: NewQuiz) => {
    setCurrentQuiz(quiz);
    setMessage(`Selected Quiz ID: ${quiz.QuizID} (Status: ${quiz.QuizStatus})`);
    // Load quiz questions and results when selecting a quiz
    await loadQuizQuestions(quiz.QuizID);
    await loadQuizResults(quiz.QuizID);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">New Quiz Admin Panel</h2>
        <div className="flex items-center gap-2">
          <Badge variant="outline">Using New Table Structure</Badge>
          <Badge variant={isConnected ? "default" : "secondary"}>
            📡 PubNub: {isConnected ? "Connected" : "Disconnected"}
          </Badge>
        </div>
      </div>

      {/* Status Message */}
      {message && (
        <Card>
          <CardContent className="pt-4">
            <p className={`text-sm ${message.includes('✅') ? 'text-green-600' : message.includes('❌') ? 'text-red-600' : 'text-blue-600'}`}>
              {message}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Step 1: Create New Quiz */}
      <Card>
        <CardHeader>
          <CardTitle>Create New Quiz</CardTitle>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={handleCreateQuiz} 
            disabled={loading}
            className="w-full"
            size="lg"
          >
            {loading ? 'Creating...' : 'Create Quiz (5 Questions)'}
          </Button>
        </CardContent>
      </Card>

      {/* Existing Quizzes - Collapsible */}
      <Card>
        <Collapsible open={existingQuizzesExpanded} onOpenChange={setExistingQuizzesExpanded}>
          <CardHeader>
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between w-full cursor-pointer hover:bg-gray-50 -m-4 p-4 rounded">
                <div className="flex items-center gap-2">
                  {existingQuizzesExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                  <CardTitle>Existing Quizzes ({quizzes.length})</CardTitle>
                </div>
              </div>
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              {quizzes.length === 0 ? (
                <p className="text-gray-500">No quizzes created yet. Create your first quiz above!</p>
              ) : (
                <div className="space-y-2">
                  {quizzes.map((quiz) => (
                    <div key={quiz.QuizID} className="flex items-center justify-between p-3 border rounded">
                      <div className="flex items-center gap-3">
                        <Badge variant={quiz.QuizStatus === 'open' ? 'default' : 'secondary'}>
                          Quiz {quiz.QuizID}
                        </Badge>
                        <span>Questions: {quiz.NumQuestions}</span>
                        <Badge variant={quiz.QuizStatus === 'open' ? 'default' : 'outline'}>
                          {quiz.QuizStatus}
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleSelectQuiz(quiz)}
                          disabled={loading}
                        >
                          Select
                        </Button>
                        {quiz.QuizStatus === 'open' ? (
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => handleCloseQuiz(quiz.QuizID)}
                            disabled={loading}
                          >
                            Close
                          </Button>
                        ) : (
                          <Button 
                            size="sm"
                            onClick={() => handleOpenQuiz(quiz.QuizID)}
                            disabled={loading}
                          >
                            Open
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* Current Quiz Controls */}
      {currentQuiz && (
        <Card>
          <CardHeader>
            <CardTitle>
              Current Quiz: {currentQuiz.QuizID} 
              <Badge className="ml-2" variant={currentQuiz.QuizStatus === 'open' ? 'default' : 'secondary'}>
                {currentQuiz.QuizStatus}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <span>Questions Sent: {quizQuestions.length}</span>
              <span className="text-sm text-gray-600">
                Target: {currentQuiz.NumQuestions} questions
              </span>
              <Button 
                onClick={handleSendQuestion}
                disabled={loading || currentQuiz.QuizStatus !== 'open' || quizQuestions.length >= currentQuiz.NumQuestions}
              >
                {loading ? 'Sending...' : 'Send Random Question'}
              </Button>
              <Button 
                onClick={handleResetQuiz}
                disabled={loading || currentQuiz.QuizStatus !== 'open'}
                variant="outline"
                className="text-red-600 border-red-300 hover:bg-red-50"
              >
                Reset Quiz
              </Button>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.min((quizQuestions.length / currentQuiz.NumQuestions) * 100, 100)}%` }}
              ></div>
            </div>
            
            {currentQuiz.QuizStatus === 'open' && (
              <div className="text-sm text-green-600 bg-green-50 p-2 rounded">
                ✅ This quiz is active and ready for players to join!
              </div>
            )}
            
            {quizQuestions.length >= currentQuiz.NumQuestions && (
              <div className="text-sm text-blue-600 bg-blue-50 p-2 rounded">
                🎯 Quiz complete! All {currentQuiz.NumQuestions} questions have been sent.
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Quiz Questions Sent */}
      {currentQuiz && quizQuestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Questions Sent to Quiz ({quizQuestions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {quizQuestions.map((qLog, index) => {
                const question = qLog.question;
                return (
                  <div key={qLog.QLogID} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="outline">Question {index + 1}</Badge>
                      <Badge variant="secondary">ID: {question.QuestionID}</Badge>
                    </div>
                    <p className="font-medium mb-2">{question.Question}</p>
                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-gray-200 flex items-center justify-center text-xs">A</span>
                        <span>{question.Option0}</span>
                        {question.CorrectAnswer === 'Option0' && <span className="text-green-600 text-xs">✓</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-gray-200 flex items-center justify-center text-xs">B</div>
                        <span>{question.Option1}</span>
                        {question.CorrectAnswer === 'Option1' && <span className="text-green-600 text-xs">✓</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-gray-200 flex items-center justify-center text-xs">C</span>
                        <span>{question.Option2}</span>
                        {question.CorrectAnswer === 'Option2' && <span className="text-green-600 text-xs">✓</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Question Display */}
      {currentQuestion && (
        <Card>
          <CardHeader>
            <CardTitle>Last Question Sent (ID: {currentQuestion.QuestionID})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <p className="font-medium text-lg">{currentQuestion.Question}</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant={currentQuestion.CorrectAnswer === 'Option0' ? 'default' : 'outline'}>A</Badge>
                  <span>{currentQuestion.Option0}</span>
                  {currentQuestion.CorrectAnswer === 'Option0' && <span className="text-green-600">✓ Correct</span>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={currentQuestion.CorrectAnswer === 'Option1' ? 'default' : 'outline'}>B</Badge>
                  <span>{currentQuestion.Option1}</span>
                  {currentQuestion.CorrectAnswer === 'Option1' && <span className="text-green-600">✓ Correct</span>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={currentQuestion.CorrectAnswer === 'Option2' ? 'default' : 'outline'}>C</Badge>
                  <span>{currentQuestion.Option2}</span>
                  {currentQuestion.CorrectAnswer === 'Option2' && <span className="text-green-600">✓ Correct</span>}
                </div>
              </div>
              {currentQuestion.Explanation && (
                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
                  <p className="text-sm text-blue-800">
                    <strong>Explanation:</strong> {currentQuestion.Explanation}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Players List - Collapsible */}
      <Card>
        <Collapsible open={playersExpanded} onOpenChange={setPlayersExpanded}>
          <CardHeader>
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between w-full cursor-pointer hover:bg-gray-50 -m-4 p-4 rounded">
                <div className="flex items-center gap-2">
                  {playersExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                  <CardTitle>Players ({players.length})</CardTitle>
                </div>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={(e) => {
                    e.stopPropagation();
                    loadPlayers();
                  }}
                  disabled={loading}
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Refresh
                </Button>
              </div>
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              {players.length === 0 ? (
                <p className="text-gray-500">No players have joined yet.</p>
              ) : (
                <div className="space-y-2">
                  {players.map((player) => (
                    <div key={player.PlayerID} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">ID: {player.PlayerID}</Badge>
                        <span>{player.PlayerName}</span>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        Ready
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 text-sm text-gray-600">
                Players can join by clicking "JOIN AS PLAYER" on the main page
              </div>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* Quiz Results */}
      {currentQuiz && quizResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Quiz Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {quizResults.map((result, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">#{index + 1}</Badge>
                    <span className="font-medium">{result.playerName}</span>
                    <span className="text-sm text-gray-600">
                      {result.correct}/{result.total} correct
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">
                      {Math.round((result.correct / result.total) * 100)}%
                    </span>
                    <Badge 
                      variant={result.correct >= result.total * 0.6 ? "default" : "secondary"}
                    >
                      {result.correct >= result.total * 0.6 ? "Pass" : "Fail"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* PubNub Message Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>📡 PubNub Message Logs ({pubnubLogs.length})</CardTitle>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => setPubnubLogs([])}
              disabled={pubnubLogs.length === 0}
            >
              Clear Logs
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {pubnubLogs.length === 0 ? (
            <p className="text-gray-500">No PubNub messages yet. Messages will appear here when questions are sent.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {pubnubLogs.map((log, index) => (
                <div key={index} className={`p-3 border rounded text-sm ${
                  log.type === 'sent' ? 'bg-blue-50 border-blue-200' : 'bg-green-50 border-green-200'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`font-medium ${
                      log.type === 'sent' ? 'text-blue-700' : 'text-green-700'
                    }`}>
                      {log.type === 'sent' ? '📤 Sent' : '📥 Received'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {log.timestamp.toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 mb-1">
                    Channel: <code className="bg-gray-100 px-1 rounded">{log.channel}</code>
                  </div>
                  <div className="text-xs">
                    <strong>Message:</strong> {JSON.stringify(log.message, null, 2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Comprehensive PubNub Activity Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>📋 Comprehensive PubNub Activity Logs</CardTitle>
            <div className="flex gap-2">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => {
                  const stats = pubnubLogger.getStats();
                  console.log('PubNub Log Statistics:', stats);
                  alert(`Total Logs: ${stats.total}\nBy Type: ${JSON.stringify(stats.byType, null, 2)}`);
                }}
              >
                View Stats
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => {
                  const csv = pubnubLogger.exportLogsCSV();
                  if (csv) {
                    const blob = new Blob([csv], { type: 'text/csv' });
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `pubnub-logs-${new Date().toISOString().split('T')[0]}.csv`;
                    a.click();
                    window.URL.revokeObjectURL(url);
                  }
                }}
              >
                Export CSV
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => {
                  const json = pubnubLogger.exportLogs();
                  const blob = new Blob([json], { type: 'application/json' });
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `pubnub-logs-${new Date().toISOString().split('T')[0]}.json`;
                  a.click();
                  window.URL.revokeObjectURL(url);
                }}
              >
                Export JSON
              </Button>
              <Button 
                size="sm" 
                variant="destructive" 
                onClick={() => {
                  if (confirm('Are you sure you want to clear all PubNub activity logs? This cannot be undone.')) {
                    pubnubLogger.clearLogs();
                    setMessage('✅ All PubNub activity logs cleared');
                  }
                }}
              >
                Clear All Logs
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Log Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
              {(() => {
                const stats = pubnubLogger.getStats();
                return (
                  <>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
                      <div className="text-sm text-gray-600">Total Logs</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{stats.byType.sent || 0}</div>
                      <div className="text-sm text-gray-600">Messages Sent</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{stats.byType.received || 0}</div>
                      <div className="text-sm text-gray-600">Messages Received</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">{stats.byType.connection || 0}</div>
                      <div className="text-sm text-gray-600">Connections</div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap gap-2">
              <select 
                className="px-3 py-2 border rounded text-sm"
                onChange={(e) => {
                  const type = e.target.value as any;
                  const filteredLogs = type ? pubnubLogger.getLogsByType(type) : pubnubLogger.getLogs();
                  console.log(`Filtered logs by type: ${type}`, filteredLogs);
                }}
              >
                <option value="">All Types</option>
                <option value="sent">Sent Messages</option>
                <option value="received">Received Messages</option>
                <option value="connection">Connections</option>
                <option value="disconnection">Disconnections</option>
                <option value="error">Errors</option>
              </select>
              
              {currentQuiz && (
                <select 
                  className="px-3 py-2 border rounded text-sm"
                  onChange={(e) => {
                    const quizId = parseInt(e.target.value);
                    const filteredLogs = quizId ? pubnubLogger.getLogsByQuiz(quizId) : pubnubLogger.getLogs();
                    console.log(`Filtered logs by quiz: ${quizId}`, filteredLogs);
                  }}
                >
                  <option value="">All Quizzes</option>
                  <option value={currentQuiz.QuizID}>Quiz {currentQuiz.QuizID}</option>
                </select>
              )}
            </div>

            {/* Log Entries */}
            <div className="max-h-96 overflow-y-auto space-y-2">
              {(() => {
                const logs = pubnubLogger.getLogs();
                if (logs.length === 0) {
                  return (
                    <p className="text-gray-500 text-center py-8">
                      No PubNub activity logs yet. Activity will appear here as the app is used.
                    </p>
                  );
                }
                
                return logs.map((log, index) => (
                  <div key={index} className={`p-3 border rounded text-sm ${
                    log.type === 'sent' ? 'bg-blue-50 border-blue-200' :
                    log.type === 'received' ? 'bg-green-50 border-green-200' :
                    log.type === 'connection' ? 'bg-purple-50 border-purple-200' :
                    log.type === 'disconnection' ? 'bg-orange-50 border-orange-200' :
                    'bg-red-50 border-red-200'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          log.type === 'sent' ? 'bg-blue-200 text-blue-800' :
                          log.type === 'received' ? 'bg-green-200 text-green-800' :
                          log.type === 'connection' ? 'bg-purple-200 text-purple-800' :
                          log.type === 'disconnection' ? 'bg-orange-200 text-orange-800' :
                          'bg-red-200 text-red-800'
                        }`}>
                          {log.type.toUpperCase()}
                        </span>
                        {log.channel && (
                          <code className="px-2 py-1 bg-gray-100 rounded text-xs">
                            {log.channel}
                          </code>
                        )}
                        {log.userId && (
                          <span className="text-xs text-gray-600">
                            User: {log.userId}
                          </span>
                        )}
                        {log.quizId && (
                          <span className="text-xs text-gray-600">
                            Quiz: {log.quizId}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    
                    {log.details && (
                      <div className="text-sm mb-2">
                        <strong>Details:</strong> {log.details}
                      </div>
                    )}
                    
                    {log.error && (
                      <div className="text-sm text-red-600 mb-2">
                        <strong>Error:</strong> {log.error}
                      </div>
                    )}
                    
                    {log.message && (
                      <div className="text-xs">
                        <strong>Message:</strong> 
                        <pre className="mt-1 p-2 bg-gray-100 rounded overflow-x-auto">
                          {JSON.stringify(log.message, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                ));
              })()}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NewQuizAdminPanel;

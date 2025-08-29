import { supabase } from './supabase';

// New table interfaces
export interface NewQuiz {
  QuizID: number;
  NumQuestions: number;
  QuizStatus: 'open' | 'closed';
}

export interface NewPlayer {
  PlayerID: number;
  PlayerName: string;
}

export interface NewQuestion {
  QuestionID: number;
  Question: string;
  Options: any; // JSONB
  Option0: string;
  Option1: string;
  Option2: string;
  CorrectAnswer: string; // 'Option0', 'Option1', or 'Option2'
  Explanation: string;
}

export interface NewQuizQLog {
  QLogID: number;
  Quiz: number; // QuizID
  QuestionID: number;
}

export interface NewQuizQLogWithQuestion {
  QLogID: number;
  Quiz: number;
  QuestionID: number;
  question: NewQuestion;
}

export interface NewQuizALog {
  ALogID: number;
  Quiz: number; // QuizID
  QLogID: number;
  PlayerID: number;
  IsRight: boolean;
  IsFastest: boolean;
}

export interface CreateQuizData {
  title: string;
  created_by: string;
  num_questions?: number;
}

export class NewQuizService {
  // 1. Admin creates a new quiz
  static async createQuiz(data: CreateQuizData): Promise<NewQuiz | null> {
    try {
      // First, close all existing quizzes
      const { error: closeError } = await supabase
        .from('_New_Quizes')
        .update({ QuizStatus: 'closed' })
        .neq('QuizID', 0); // Update all existing quizzes

      if (closeError) {
        console.error('Error closing existing quizzes:', closeError);
        // Continue anyway, don't fail the quiz creation
      }

      // Create a new quiz in _New_Quizes table
      const { data: quiz, error } = await supabase
        .from('_New_Quizes')
        .insert({
          NumQuestions: data.num_questions || 10,
          QuizStatus: 'open' // Start as open, automatically active
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating quiz:', error);
        return null;
      }

      console.log('✅ Quiz created successfully and opened:', quiz);
      return quiz;
    } catch (error) {
      console.error('Error in createQuiz:', error);
      return null;
    }
  }

  // Get all quizzes
  static async getAllQuizzes(): Promise<NewQuiz[]> {
    try {
      console.log('🔄 getAllQuizzes: Starting...');
      console.log('🔄 getAllQuizzes: Supabase client:', supabase);
      
      const { data: quizzes, error } = await supabase
        .from('_New_Quizes')
        .select('*')
        .order('QuizID', { ascending: false });

      console.log('🔄 getAllQuizzes: Query result:', { data: quizzes, error });

      if (error) {
        console.error('❌ Error fetching quizzes:', error);
        return [];
      }

      console.log('✅ getAllQuizzes: Success, returning', quizzes?.length || 0, 'quizzes');
      return quizzes || [];
    } catch (error) {
      console.error('❌ Error in getAllQuizzes:', error);
      return [];
    }
  }

  // Get a specific quiz
  static async getQuiz(quizId: number): Promise<NewQuiz | null> {
    try {
      const { data: quiz, error } = await supabase
        .from('_New_Quizes')
        .select('*')
        .eq('QuizID', quizId)
        .single();

      if (error) {
        console.error('Error fetching quiz:', error);
        return null;
      }

      return quiz;
    } catch (error) {
      console.error('Error in getQuiz:', error);
      return null;
    }
  }

  // Update quiz status
  static async updateQuizStatus(quizId: number, status: 'open' | 'closed'): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('_New_Quizes')
        .update({ QuizStatus: status })
        .eq('QuizID', quizId);

      if (error) {
        console.error('Error updating quiz status:', error);
        return false;
      }

      console.log(`✅ Quiz ${quizId} status updated to: ${status}`);
      return true;
    } catch (error) {
      console.error('Error in updateQuizStatus:', error);
      return false;
    }
  }

  // 2. Player joins the game (creates/gets player)
  static async joinGame(playerName: string): Promise<NewPlayer | null> {
    try {
      // First try to get existing player
      const { data: existingPlayer, error: fetchError } = await supabase
        .from('_New_Players')
        .select('*')
        .eq('PlayerName', playerName)
        .single();

      if (existingPlayer) {
        console.log('✅ Player already exists:', existingPlayer);
        return existingPlayer;
      }

      // If player doesn't exist, create new one
      const { data: newPlayer, error: insertError } = await supabase
        .from('_New_Players')
        .insert({
          PlayerName: playerName
        })
        .select()
        .single();

      if (insertError) {
        console.error('Error creating player:', insertError);
        return null;
      }

      console.log('✅ New player created:', newPlayer);
      return newPlayer;
    } catch (error) {
      console.error('Error in joinGame:', error);
      return null;
    }
  }

  // 3. Admin sends first question (adds to QuizQLog)
  static async addQuestionToQuiz(quizId: number, questionId: number): Promise<NewQuizQLog | null> {
    try {
      const { data: qLog, error } = await supabase
        .from('_New_QuizQLog')
        .insert({
          Quiz: quizId,
          QuestionID: questionId
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding question to quiz:', error);
        return null;
      }

      console.log('✅ Question added to quiz:', qLog);
      return qLog;
    } catch (error) {
      console.error('Error in addQuestionToQuiz:', error);
      return null;
    }
  }

  // Get all questions for a quiz
  static async getQuizQuestions(quizId: number): Promise<NewQuizQLogWithQuestion[]> {
    try {
      const { data: quizQuestions, error } = await supabase
        .from('_New_QuizQLog')
        .select(`
          *,
          question:_New_Questions(*)
        `)
        .eq('Quiz', quizId)
        .order('QLogID', { ascending: true });

      if (error) {
        console.error('Error fetching quiz questions:', error);
        return [];
      }

      return quizQuestions || [];
    } catch (error) {
      console.error('Error in getQuizQuestions:', error);
      return [];
    }
  }

  // Clear all questions from a quiz (reset functionality)
  static async clearQuizQuestions(quizId: number): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('_New_QuizQLog')
        .delete()
        .eq('Quiz', quizId);

      if (error) {
        console.error('Error clearing quiz questions:', error);
        return false;
      }

      console.log('✅ Quiz questions cleared for quiz:', quizId);
      return true;
    } catch (error) {
      console.error('Error in clearQuizQuestions:', error);
      return false;
    }
  }

  // Get a random question from the question bank
  static async getRandomQuestion(): Promise<NewQuestion | null> {
    try {
      const { data: questions, error } = await supabase
        .from('_New_Questions')
        .select('*');

      if (error || !questions || questions.length === 0) {
        console.error('Error fetching questions:', error);
        return null;
      }

      // Return a random question
      const randomIndex = Math.floor(Math.random() * questions.length);
      return questions[randomIndex];
    } catch (error) {
      console.error('Error in getRandomQuestion:', error);
      return null;
    }
  }

  // Submit an answer for a question (NO database insert - admin handles this via PubNub)
  static async submitAnswer(
    quizId: number,
    qLogId: number,
    playerId: number,
    selectedOption: string
  ): Promise<{ isCorrect: boolean; explanation: string } | null> {
    try {
      console.log('🔄 Checking answer correctness:', { quizId, qLogId, playerId, selectedOption });

      // Get the question to check if answer is correct
      const { data: qLog, error: qLogError } = await supabase
        .from('_New_QuizQLog')
        .select(`
          QLogID,
          Quiz,
          QuestionID,
          question:_New_Questions(*)
        `)
        .eq('QLogID', qLogId)
        .single();

      if (qLogError || !qLog) {
        console.error('Error fetching question log:', qLogError);
        return null;
      }

      // Handle both single object and array responses from Supabase
      if (!qLog.question) {
        console.error('No question found for QLogID:', qLogId);
        return null;
      }

      // Extract question - handle both array and single object responses
      let question: NewQuestion;
      if (Array.isArray(qLog.question)) {
        if (qLog.question.length === 0) {
          console.error('No question found in array for QLogID:', qLogId);
          return null;
        }
        question = qLog.question[0] as NewQuestion;
      } else {
        question = qLog.question as NewQuestion;
      }
      
      if (!question || !question.CorrectAnswer) {
        console.error('Question missing CorrectAnswer:', question);
        return null;
      }

      const isCorrect = question.CorrectAnswer === selectedOption;
      const explanation = question.Explanation || '';

      console.log('✅ Answer check complete:', { isCorrect, explanation });
      
      return { isCorrect, explanation };
    } catch (error) {
      console.error('Error in submitAnswer:', error);
      return null;
    }
  }

  // Admin function: Record answer in database (called when processing PubNub messages)
  static async recordAnswerByAdmin(
    quizId: number,
    qLogId: number,
    playerId: number,
    isCorrect: boolean,
    timestamp: number
  ): Promise<any> {
    try {
      console.log('🔄 Admin recording answer:', { quizId, qLogId, playerId, isCorrect, timestamp });

      // FIRST: Check if this player has already answered this specific question
      const { data: existingAnswer, error: duplicateCheckError } = await supabase
        .from('_New_QuizALog')
        .select('ALogID')
        .eq('QLogID', qLogId)
        .eq('PlayerID', playerId)
        .maybeSingle();

      if (duplicateCheckError) {
        console.error('Error checking for duplicate answer:', duplicateCheckError);
        return null;
      }

      if (existingAnswer) {
        console.log('🔄 Duplicate answer detected, skipping:', { qLogId, playerId });
        return null; // Player has already answered this question
      }

      // Check if this is the first correct answer for this question (for fastest answer)
      let isFastest = false;
      
      if (isCorrect) {
        const { data: existingCorrectAnswers, error: checkError } = await supabase
          .from('_New_QuizALog')
          .select('ALogID')
          .eq('QLogID', qLogId)
          .eq('IsRight', true);

        if (checkError) {
          console.error('Error checking existing correct answers:', checkError);
        } else {
          // If no correct answers exist yet, this is the first correct answer
          isFastest = !existingCorrectAnswers || existingCorrectAnswers.length === 0;
        }
      }

      // Record the answer in _New_QuizALog
      const { data: answerLog, error: answerError } = await supabase
        .from('_New_QuizALog')
        .insert({
          Quiz: quizId,
          QLogID: qLogId,
          PlayerID: playerId,
          IsRight: isCorrect,
          IsFastest: isFastest
        })
        .select()
        .single();

      if (answerError) {
        console.error('Error recording answer:', answerError);
        return null;
      }

      console.log('✅ Answer recorded by admin:', answerLog);
      return answerLog;
    } catch (error) {
      console.error('Error in recordAnswerByAdmin:', error);
      return null;
    }
  }

  // Get all players
  static async getAllPlayers(): Promise<NewPlayer[]> {
    try {
      const { data: players, error } = await supabase
        .from('_New_Players')
        .select('*')
        .order('PlayerID', { ascending: true });

      if (error) {
        console.error('Error fetching players:', error);
        return [];
      }

      return players || [];
    } catch (error) {
      console.error('Error in getAllPlayers:', error);
      return [];
    }
  }

  // Get quiz results/leaderboard
  static async getQuizResults(quizId: number): Promise<any[]> {
    try {
      const { data: results, error } = await supabase
        .from('_New_QuizALog')
        .select(`
          *,
          player:_New_Players(PlayerName)
        `)
        .eq('Quiz', quizId);

      if (error) {
        console.error('Error fetching quiz results:', error);
        return [];
      }

      // Group by player and calculate scores
      const playerScores: { [key: string]: { correct: number; total: number; playerName: string } } = {};
      
      results?.forEach(result => {
        const playerName = (result.player as any)?.PlayerName || 'Unknown';
        if (!playerScores[playerName]) {
          playerScores[playerName] = { correct: 0, total: 0, playerName };
        }
        playerScores[playerName].total++;
        if (result.IsRight) {
          playerScores[playerName].correct++;
        }
      });

      return Object.values(playerScores).sort((a, b) => b.correct - a.correct);
    } catch (error) {
      console.error('Error in getQuizResults:', error);
      return [];
    }
  }
}

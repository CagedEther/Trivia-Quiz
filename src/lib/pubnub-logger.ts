// PubNub Logger Utility
// Stores every PubNub message to a persistent log file

export interface PubNubLogEntry {
  timestamp: string;
  type: 'sent' | 'received' | 'connection' | 'disconnection' | 'error';
  channel?: string;
  message?: any;
  userId?: string;
  quizId?: number;
  details?: string;
  error?: string;
}

class PubNubLogger {
  private logs: PubNubLogEntry[] = [];
  private maxLogs = 1000; // Keep last 1000 logs in memory
  private logFileName = 'pubnub-activity.log';

  constructor() {
    this.loadExistingLogs();
  }

  // Log a message
  log(entry: Omit<PubNubLogEntry, 'timestamp'>) {
    const logEntry: PubNubLogEntry = {
      ...entry,
      timestamp: new Date().toISOString()
    };

    // Add to memory
    this.logs.unshift(logEntry);
    
    // Keep only last maxLogs entries
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs);
    }

    // Save to file
    this.saveToFile(logEntry);

    // Also log to console for debugging
    console.log(`📡 PubNub Logger:`, logEntry);

    return logEntry;
  }

  // Log sent message
  logSent(channel: string, message: any, userId?: string, quizId?: number) {
    return this.log({
      type: 'sent',
      channel,
      message,
      userId,
      quizId,
      details: `Message sent to channel ${channel}`
    });
  }

  // Log received message
  logReceived(channel: string, message: any, userId?: string, quizId?: number) {
    return this.log({
      type: 'received',
      channel,
      message,
      userId,
      quizId,
      details: `Message received from channel ${channel}`
    });
  }

  // Log connection event
  logConnection(userId?: string, quizId?: number) {
    return this.log({
      type: 'connection',
      userId,
      quizId,
      details: 'PubNub connection established'
    });
  }

  // Log disconnection event
  logDisconnection(userId?: string, quizId?: number) {
    return this.log({
      type: 'disconnection',
      userId,
      quizId,
      details: 'PubNub connection closed'
    });
  }

  // Log error
  logError(error: string, channel?: string, userId?: string, quizId?: number) {
    return this.log({
      type: 'error',
      channel,
      userId,
      quizId,
      error,
      details: 'PubNub error occurred'
    });
  }

  // Get all logs
  getLogs(): PubNubLogEntry[] {
    return [...this.logs];
  }

  // Get logs by type
  getLogsByType(type: PubNubLogEntry['type']): PubNubLogEntry[] {
    return this.logs.filter(log => log.type === type);
  }

  // Get logs by channel
  getLogsByChannel(channel: string): PubNubLogEntry[] {
    return this.logs.filter(log => log.channel === channel);
  }

  // Get logs by quiz
  getLogsByQuiz(quizId: number): PubNubLogEntry[] {
    return this.logs.filter(log => log.quizId === quizId);
  }

  // Get logs by user
  getLogsByUser(userId: string): PubNubLogEntry[] {
    return this.logs.filter(log => log.userId === userId);
  }

  // Clear all logs
  clearLogs() {
    this.logs = [];
    this.clearLogFile();
  }

  // Export logs to JSON
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  // Export logs to CSV
  exportLogsCSV(): string {
    if (this.logs.length === 0) return '';
    
    const headers = ['Timestamp', 'Type', 'Channel', 'User ID', 'Quiz ID', 'Details', 'Error', 'Message'];
    const rows = this.logs.map(log => [
      log.timestamp,
      log.type,
      log.channel || '',
      log.userId || '',
      log.quizId || '',
      log.details || '',
      log.error || '',
      log.message ? JSON.stringify(log.message) : ''
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  // Save log entry to file
  private saveToFile(logEntry: PubNubLogEntry) {
    try {
      // In a browser environment, we'll use localStorage as a fallback
      // In a Node.js environment, we could write to actual files
      if (typeof window !== 'undefined') {
        // Browser environment - use localStorage
        const existingLogs = localStorage.getItem('pubnub-logs') || '[]';
        const logs = JSON.parse(existingLogs);
        logs.unshift(logEntry);
        
        // Keep only last 1000 logs in localStorage
        if (logs.length > 1000) {
          logs.splice(1000);
        }
        
        localStorage.setItem('pubnub-logs', JSON.stringify(logs));
      }
    } catch (error) {
      console.error('Failed to save log to file:', error);
    }
  }

  // Load existing logs from file
  private loadExistingLogs() {
    try {
      if (typeof window !== 'undefined') {
        // Browser environment - load from localStorage
        const existingLogs = localStorage.getItem('pubnub-logs');
        if (existingLogs) {
          this.logs = JSON.parse(existingLogs);
        }
      }
    } catch (error) {
      console.error('Failed to load existing logs:', error);
    }
  }

  // Clear log file
  private clearLogFile() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('pubnub-logs');
      }
    } catch (error) {
      console.error('Failed to clear log file:', error);
    }
  }

  // Get log statistics
  getStats() {
    const total = this.logs.length;
    const byType = this.logs.reduce((acc, log) => {
      acc[log.type] = (acc[log.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byChannel = this.logs.reduce((acc, log) => {
      if (log.channel) {
        acc[log.channel] = (acc[log.channel] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    return {
      total,
      byType,
      byChannel,
      firstLog: this.logs[this.logs.length - 1]?.timestamp,
      lastLog: this.logs[0]?.timestamp
    };
  }
}

// Create singleton instance
export const pubnubLogger = new PubNubLogger();

// Export the class for testing
export { PubNubLogger };



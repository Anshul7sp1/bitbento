// Simple logger utility
const fs = require('fs');
const path = require('path');

const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

const LOG_LEVEL = process.env.LOG_LEVEL || 'info';
const currentLevel = LOG_LEVELS[LOG_LEVEL.toUpperCase()] || LOG_LEVELS.INFO;

// Ensure logs directory exists
const logsDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logFile = path.join(logsDir, `bitbento-${new Date().toISOString().split('T')[0]}.log`);

function formatMessage(level, message, data) {
  const timestamp = new Date().toISOString();
  const dataStr = data ? ` ${JSON.stringify(data)}` : '';
  return `[${timestamp}] [${level}] ${message}${dataStr}\n`;
}

function writeLog(level, message, data) {
  const formattedMessage = formatMessage(level, message, data);
  
  // Write to file
  try {
    fs.appendFileSync(logFile, formattedMessage);
  } catch (error) {
    console.error('Failed to write to log file:', error);
  }
  
  // Also output to console
  const consoleMethod = level === 'ERROR' ? 'error' : level === 'WARN' ? 'warn' : 'log';
  console[consoleMethod](formattedMessage.trim());
}

const logger = {
  error: (message, data) => {
    if (currentLevel >= LOG_LEVELS.ERROR) {
      writeLog('ERROR', message, data);
    }
  },
  
  warn: (message, data) => {
    if (currentLevel >= LOG_LEVELS.WARN) {
      writeLog('WARN', message, data);
    }
  },
  
  info: (message, data) => {
    if (currentLevel >= LOG_LEVELS.INFO) {
      writeLog('INFO', message, data);
    }
  },
  
  debug: (message, data) => {
    if (currentLevel >= LOG_LEVELS.DEBUG) {
      writeLog('DEBUG', message, data);
    }
  }
};

module.exports = logger;

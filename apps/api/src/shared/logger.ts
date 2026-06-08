import winston from 'winston';
import fs from 'fs';
import { env } from '../config/env.js';

if (env.NODE_ENV === 'production') {
  fs.mkdirSync('logs', { recursive: true });
}

const { combine, timestamp, printf, colorize, errors } = winston.format;

/**
 * Custom log format for development: colorized, readable, single-line.
 */
const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ timestamp, level, message, stack, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}: ${stack || message}${metaStr}`;
  }),
);

/**
 * Production format: JSON for structured logging / log aggregation.
 */
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  winston.format.json(),
);

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: env.NODE_ENV === 'production' ? prodFormat : devFormat,
  transports: [
    new winston.transports.Console(),
    // In production, also write to files
    ...(env.NODE_ENV === 'production'
      ? [
          new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
          new winston.transports.File({ filename: 'logs/combined.log' }),
        ]
      : []),
  ],
  // Don't exit on uncaught exceptions — let the error handler deal with it
  exitOnError: false,
});

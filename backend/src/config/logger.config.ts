import { Params } from 'nestjs-pino';

export const buildLoggerOptions = (level: string, nodeEnv: string): Params => {
  const isDev = nodeEnv !== 'production';
  return {
    pinoHttp: {
      level,
      transport: isDev
        ? {
            target: 'pino-pretty',
            options: {
              singleLine: true,
              colorize: true,
              translateTime: 'SYS:HH:MM:ss.l',
              ignore: 'pid,hostname,req,res,responseTime',
              messageFormat: '[{context}] {msg}',
            },
          }
        : undefined,
      autoLogging: {
        ignore: (req) => req.url === '/health',
      },
      serializers: {
        req: (req) => ({
          method: req.method,
          url: req.url,
        }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    },
  };
};

import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

/**
 * Mengambil nama file dan nomor baris pemanggil logger.
 */
function getCaller() {
    const originalPrepareStackTrace = Error.prepareStackTrace;
    try {
        Error.prepareStackTrace = (_, stack) => stack;
        const error = new Error();
        const stack = /** @type {any} */ (error.stack);
        Error.prepareStackTrace = originalPrepareStackTrace;

        for (const callSite of stack) {
            const fileName = callSite.getFileName();
            if (!fileName) continue;

            if (
                fileName.includes('logger.js') ||
                fileName.includes('node_modules')
            ) {
                continue;
            }

            return `${path.basename(fileName)}:${callSite.getLineNumber()}`;
        }
    } catch (err) {
        Error.prepareStackTrace = originalPrepareStackTrace;
    }
    return 'unknown:0';
}

const MAGENTA = '\x1b[35m';
const RESET = '\x1b[0m';

/**
 * Format log khusus terminal (Pintar: Otomatis Stringify objek tambahan)
 */
const consoleLogFormat = winston.format.printf(
    (info) => {
        const { timestamp, level, message, caller, stack, ...rest } = info;
        const coloredTimestamp = `${MAGENTA}${timestamp}${RESET}`;

        // Membersihkan meta dari property internal winston sebelum di-print
        const cleanMeta = { ...rest };
        delete cleanMeta[Symbol.for('level')];
        delete cleanMeta[Symbol.for('message')];
        delete cleanMeta[Symbol.for('splat')];

        const meta = Object.keys(cleanMeta).length
            ? `\n${JSON.stringify(cleanMeta, null, 2)}`
            : '';

        return `${coloredTimestamp}-${caller}-${level}: ${message}${meta}${stack ? `\n${stack}` : ''}`;
    }
);

/**
 * Format log khusus file.
 */
const fileLogFormat = winston.format.printf(
    ({ timestamp, level, message, caller, stack, ...rest }) => {
        const cleanMeta = { ...rest };
        delete cleanMeta[Symbol.for('level')];
        delete cleanMeta[Symbol.for('message')];
        delete cleanMeta[Symbol.for('splat')];

        const meta = Object.keys(cleanMeta).length ? ` ${JSON.stringify(cleanMeta)}` : '';
        return `${timestamp}-${caller}-${level}: ${message}${meta}${stack ? `\n${stack}` : ''}`;
    }
);

const levelFilter = (level) => {
    return winston.format((info) => {
        return info.level === level ? info : false;
    })();
};

const baseFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat()
);

const winstonLogger = winston.createLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(
                baseFormat,
                winston.format.colorize({ all: true }),
                consoleLogFormat
            )
        }),
        new DailyRotateFile({
            dirname: 'logs',
            filename: 'error-%DATE%.log',
            auditFile: 'logs/audit/error-audit.json',
            datePattern: 'YYYY-MM-DD',
            maxSize: '10m',
            maxFiles: '14d',
            zippedArchive: true,
            level: 'error',
            format: winston.format.combine(
                levelFilter('error'),
                baseFormat,
                fileLogFormat
            )
        }),
        new DailyRotateFile({
            dirname: 'logs',
            filename: 'app-%DATE%.log',
            auditFile: 'logs/audit/app-audit.json',
            datePattern: 'YYYY-MM-DD',
            maxSize: '10m',
            maxFiles: '14d',
            zippedArchive: true,
            level: 'info',
            format: winston.format.combine(
                winston.format((info) => (info.level === 'info' || info.level === 'warn' ? info : false))(),
                baseFormat,
                fileLogFormat
            )
        }),
    ]
});

/**
 * Log Helper: Menggabungkan pesan dan data tambahan secara otomatis.
 */
const handleMeta = (message, meta) => {
    let finalMessage = message.trim();
    let metaData = {};

    meta.forEach((item) => {
        if (typeof item === 'object' && item !== null) {
            metaData = { ...metaData, ...item };
        } else {
            finalMessage += ` ${item}`;
        }
    });

    return { finalMessage, metaData };
};

const logger = {
    debug(message, ...meta) {
        const { finalMessage, metaData } = handleMeta(message, meta);
        winstonLogger.debug(finalMessage, { caller: getCaller(), ...metaData });
    },

    info(message, ...meta) {
        const { finalMessage, metaData } = handleMeta(message, meta);
        winstonLogger.info(finalMessage, { caller: getCaller(), ...metaData });
    },

    warn(message, ...meta) {
        const { finalMessage, metaData } = handleMeta(message, meta);
        winstonLogger.warn(finalMessage, { caller: getCaller(), ...metaData });
    },

    error(message, ...meta) {
        const { finalMessage, metaData } = handleMeta(message, meta);
        winstonLogger.error(finalMessage, { caller: getCaller(), ...metaData });
    }
};

export default logger;

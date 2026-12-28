#!/usr/bin/env node
/**
 * PreToolUse hook for Koval UI: blocks all git write/mutating operations
 * while allowing read-only git commands.
 */

import fs from 'node:fs';
import path from 'node:path';

const PURE_READONLY_GIT_SUBCOMMANDS = new Set([
    'annotate',
    'blame',
    'cat-file',
    'check-attr',
    'check-ignore',
    'check-mailmap',
    'count-objects',
    'describe',
    'diff',
    'diff-files',
    'diff-index',
    'diff-tree',
    'for-each-ref',
    'fsck',
    'grep',
    'help',
    'log',
    'ls-files',
    'ls-remote',
    'ls-tree',
    'merge-base',
    'name-rev',
    'range-diff',
    'rev-list',
    'rev-parse',
    'shortlog',
    'show',
    'show-branch',
    'show-ref',
    'status',
    'verify-commit',
    'verify-tag',
    'version',
    'whatchanged',
]);

const GIT_OPTS_WITH_VALUE = new Set([
    '-C',
    '-c',
    '--git-dir',
    '--work-tree',
    '--namespace',
    '--super-prefix',
    '--config-env',
]);

const GIT_BOOLEAN_GLOBAL_OPTS = new Set([
    '--no-pager',
    '-p',
    '--paginate',
    '--no-replace-objects',
    '--bare',
    '--literal-pathspecs',
    '--glob-pathspecs',
    '--noglob-pathspecs',
    '--icase-pathspecs',
    '--no-optional-locks',
    '--version',
    '--help',
    '-v',
    '-h',
]);

const WRAPPER_BINARIES = new Set(['env', 'command', 'nohup', 'nice', 'time', 'sudo', 'xargs']);
const ENV_ASSIGNMENT_RE = /^[A-Za-z_][A-Za-z0-9_]*=.*/;
const OPERATOR_CHARS = new Set([';', '&', '|', '(', ')']);

function allow() {
    process.stdout.write(`${JSON.stringify({decision: 'allow'})}\n`);
    process.exit(0);
}

function deny(reason) {
    process.stdout.write(
        `${JSON.stringify({
            decision: 'deny',
            reason:
                `Blocked by Koval UI Git Guard (CRITICAL RULE #1): ${reason} ` +
                'Only read-only git operations (status, diff, log, show, blame, branch listing) are allowed.',
        })}\n`
    );
    process.exit(0);
}

function isGitBranchReadonly(args) {
    const mutatingFlags = [
        '-d',
        '-D',
        '--delete',
        '-m',
        '-M',
        '--move',
        '-c',
        '-C',
        '--copy',
        '-u',
        '--set-upstream-to',
        '--unset-upstream',
        '--edit-description',
        '-f',
        '--force',
        '--track',
        '--no-track',
    ];
    const filterFlagsWithArg = [
        '--contains',
        '--no-contains',
        '--merged',
        '--no-merged',
        '--points-at',
        '--sort',
        '--format',
    ];

    let hasListMode = false;
    const positionalArgs = [];

    for (let i = 0; i < args.length; i += 1) {
        const arg = args[i];
        if (
            mutatingFlags.includes(arg) ||
            mutatingFlags.some(flag => arg.startsWith(`${flag}=`))
        ) {
            return false;
        }
        if (arg === '-l' || arg === '--list') {
            hasListMode = true;
        } else if (filterFlagsWithArg.includes(arg)) {
            hasListMode = true;
            if (i + 1 < args.length && !args[i + 1].startsWith('-')) {
                i += 1;
            }
        } else if (filterFlagsWithArg.some(flag => arg.startsWith(`${flag}=`))) {
            hasListMode = true;
        } else if (!arg.startsWith('-')) {
            positionalArgs.push(arg);
        }
    }

    if (positionalArgs.length > 0 && !hasListMode) {
        return false;
    }
    return true;
}

function isGitRemoteReadonly(args) {
    const nonFlags = args.filter(a => !a.startsWith('-'));
    if (nonFlags.length === 0) {
        return true;
    }
    return nonFlags[0] === 'show' || nonFlags[0] === 'get-url';
}

function isGitTagReadonly(args) {
    if (args.length === 0) {
        return true;
    }
    const mutatingFlags = new Set([
        '-d',
        '--delete',
        '-a',
        '--annotate',
        '-s',
        '--sign',
        '-u',
        '-f',
        '--force',
        '-m',
        '-F',
    ]);
    if (args.some(a => mutatingFlags.has(a) || a.startsWith('-m') || a.startsWith('-u'))) {
        return false;
    }
    return args.some(a => a === '-l' || a === '--list' || a === '-v' || a === '--verify');
}

function isGitStashReadonly(args) {
    const nonFlags = args.filter(a => !a.startsWith('-'));
    if (nonFlags.length === 0) {
        return false;
    }
    return nonFlags[0] === 'list' || nonFlags[0] === 'show';
}

function isGitConfigReadonly(args) {
    const mutatingFlags = new Set([
        '--add',
        '--unset',
        '--unset-all',
        '--replace-all',
        '--remove-section',
        '--rename-section',
        '-e',
        '--edit',
    ]);
    if (args.some(a => mutatingFlags.has(a))) {
        return false;
    }
    const readonlyIndicators = new Set([
        '-l',
        '--list',
        '--get',
        '--get-all',
        '--get-regexp',
        '--get-urlmatch',
        'list',
        'get',
    ]);
    return args.some(a => readonlyIndicators.has(a));
}

function isGitReflogReadonly(args) {
    const nonFlags = args.filter(a => !a.startsWith('-'));
    if (nonFlags.length === 0) {
        return true;
    }
    return nonFlags[0] === 'show' || nonFlags[0] === 'exists';
}

function checkGitInvocation(tokens) {
    let i = 0;
    while (i < tokens.length) {
        const tok = tokens[i];
        if (GIT_OPTS_WITH_VALUE.has(tok)) {
            i += 2;
            continue;
        }
        if (
            [...GIT_OPTS_WITH_VALUE].some(opt => tok.startsWith(`${opt}=`)) ||
            tok.startsWith('--exec-path')
        ) {
            i += 1;
            continue;
        }
        if (GIT_BOOLEAN_GLOBAL_OPTS.has(tok)) {
            i += 1;
            continue;
        }
        if (tok.startsWith('-')) {
            return `Unrecognized global git flag '${tok}'.`;
        }

        const subcmd = tok;
        const subArgs = tokens.slice(i + 1);

        if (PURE_READONLY_GIT_SUBCOMMANDS.has(subcmd)) {
            return null;
        }
        if (subcmd === 'branch' && isGitBranchReadonly(subArgs)) {
            return null;
        }
        if (subcmd === 'remote' && isGitRemoteReadonly(subArgs)) {
            return null;
        }
        if (subcmd === 'tag' && isGitTagReadonly(subArgs)) {
            return null;
        }
        if (subcmd === 'stash' && isGitStashReadonly(subArgs)) {
            return null;
        }
        if (subcmd === 'config' && isGitConfigReadonly(subArgs)) {
            return null;
        }
        if (subcmd === 'reflog' && isGitReflogReadonly(subArgs)) {
            return null;
        }

        return `\`git ${subcmd}\` is a write/mutating or non-whitelisted git operation.`;
    }
    return null;
}

function checkSegment(segment) {
    let idx = 0;
    while (idx < segment.length) {
        const tok = segment[idx];
        if (ENV_ASSIGNMENT_RE.test(tok)) {
            idx += 1;
            continue;
        }
        const base = path.basename(tok);
        if (WRAPPER_BINARIES.has(base)) {
            idx += 1;
            while (idx < segment.length && segment[idx].startsWith('-')) {
                idx += 1;
            }
            continue;
        }
        break;
    }

    if (idx >= segment.length) {
        return null;
    }

    const binary = path.basename(segment[idx]);
    const rest = segment.slice(idx + 1);

    if (binary === 'git') {
        return checkGitInvocation(rest);
    }

    if (binary === 'cz' || binary === 'git-cz') {
        return `\`${binary}\` creates git commits interactively.`;
    }

    if ((binary === 'gh' || binary === 'hub') && rest.length >= 2) {
        const pair = `${rest[0]} ${rest[1]}`;
        const mutatingPairs = new Set([
            'pr create',
            'pr merge',
            'pr close',
            'release create',
            'repo sync',
        ]);
        if (mutatingPairs.has(pair)) {
            return `\`${binary} ${rest.slice(0, 3).join(' ')}\` mutates remote repository state.`;
        }
    }

    if ((binary === 'pnpm' || binary === 'npm' || binary === 'yarn' || binary === 'npx') && rest.length > 0) {
        if (rest.includes('semantic-release') && !rest.includes('--dry-run') && !rest.includes('-d')) {
            return '`semantic-release` without `--dry-run` publishes and pushes git commits/tags.';
        }
    }

    return null;
}

function tokenizeLineToSegments(line) {
    const segments = [];
    let currentSegment = [];
    let currentToken = '';
    let hasToken = false;
    let inSingleQuote = false;
    let inDoubleQuote = false;
    let escaped = false;

    const flushToken = () => {
        if (hasToken) {
            currentSegment.push(currentToken);
            currentToken = '';
            hasToken = false;
        }
    };

    const flushSegment = () => {
        flushToken();
        if (currentSegment.length > 0) {
            segments.push(currentSegment);
            currentSegment = [];
        }
    };

    for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];

        if (escaped) {
            currentToken += ch;
            hasToken = true;
            escaped = false;
            continue;
        }

        if (inSingleQuote) {
            if (ch === "'") {
                inSingleQuote = false;
            } else {
                currentToken += ch;
            }
            continue;
        }

        if (inDoubleQuote) {
            if (ch === '"') {
                inDoubleQuote = false;
            } else if (
                ch === '\\' &&
                i + 1 < line.length &&
                ['"', '\\', '$', '`', '\n'].includes(line[i + 1])
            ) {
                escaped = true;
            } else {
                currentToken += ch;
            }
            continue;
        }

        if (ch === '\\') {
            escaped = true;
            hasToken = true;
        } else if (ch === "'") {
            inSingleQuote = true;
            hasToken = true;
        } else if (ch === '"') {
            inDoubleQuote = true;
            hasToken = true;
        } else if (ch === '#' && !hasToken) {
            break;
        } else if (/\s/.test(ch)) {
            flushToken();
        } else if (OPERATOR_CHARS.has(ch)) {
            flushSegment();
        } else {
            currentToken += ch;
            hasToken = true;
        }
    }

    if (inSingleQuote || inDoubleQuote || escaped) {
        throw new SyntaxError('Unclosed shell quote or escape');
    }

    flushSegment();
    return segments;
}

function extractSubshells(cmd) {
    const subshells = [];
    let inSingleQuote = false;
    let inDoubleQuote = false;
    let escaped = false;

    for (let i = 0; i < cmd.length; i += 1) {
        const ch = cmd[i];

        if (escaped) {
            escaped = false;
            continue;
        }

        if (inSingleQuote) {
            if (ch === "'") {
                inSingleQuote = false;
            }
            continue;
        }

        if (ch === '\\') {
            escaped = true;
            continue;
        }

        if (ch === '"' && !inSingleQuote) {
            inDoubleQuote = !inDoubleQuote;
            continue;
        }

        if (ch === "'" && !inDoubleQuote) {
            inSingleQuote = true;
            continue;
        }

        if (ch === '$' && cmd[i + 1] === '(') {
            let depth = 1;
            const start = i + 2;
            let j = start;
            while (j < cmd.length && depth > 0) {
                if (cmd[j] === '\\') {
                    j += 2;
                    continue;
                }
                if (cmd[j] === '(') {
                    depth += 1;
                } else if (cmd[j] === ')') {
                    depth -= 1;
                }
                j += 1;
            }
            if (depth === 0) {
                subshells.push(cmd.slice(start, j - 1));
                i = j - 1;
            }
            continue;
        }

        if (ch === '`') {
            const start = i + 1;
            let j = start;
            while (j < cmd.length) {
                if (cmd[j] === '\\') {
                    j += 2;
                    continue;
                }
                if (cmd[j] === '`') {
                    break;
                }
                j += 1;
            }
            if (j < cmd.length && cmd[j] === '`') {
                subshells.push(cmd.slice(start, j));
                i = j;
            }
        }
    }

    return subshells;
}

function checkCommandLine(cmd) {
    for (const sub of extractSubshells(cmd)) {
        const reason = checkCommandLine(sub);
        if (reason) {
            return reason;
        }
    }

    for (const rawLine of cmd.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) {
            continue;
        }

        let segments;
        try {
            segments = tokenizeLineToSegments(line);
        } catch {
            if (/(^|[;&|()\s])git(\s|$)/.test(line)) {
                return 'Could not safely parse shell quoting in command containing `git`.';
            }
            continue;
        }

        for (const segment of segments) {
            const reason = checkSegment(segment);
            if (reason) {
                return reason;
            }
        }
    }

    return null;
}

function isDotGitPath(pathStr) {
    const normalized = pathStr.replace(/\\/g, '/');
    return normalized.split('/').includes('.git');
}

function main() {
    let payload;
    try {
        const raw = fs.readFileSync(0, 'utf8');
        payload = JSON.parse(raw);
    } catch {
        allow();
        return;
    }

    const toolCall = payload?.toolCall ?? {};
    const toolName = toolCall.name ?? '';
    const args = toolCall.args ?? {};

    if (toolName === 'write_file' || toolName === 'edit_file') {
        const targetPath = args.Path ?? args.path ?? '';
        if (typeof targetPath === 'string' && isDotGitPath(targetPath)) {
            deny(`Direct file modification inside \`.git/\` ('${targetPath}') is forbidden.`);
        }
        allow();
        return;
    }

    if (toolName === 'run_command') {
        const cmd = args.CommandLine ?? args.commandLine ?? '';
        if (typeof cmd === 'string' && cmd.trim()) {
            const reason = checkCommandLine(cmd);
            if (reason) {
                deny(reason);
            }
        }
        allow();
        return;
    }

    allow();
}

main();

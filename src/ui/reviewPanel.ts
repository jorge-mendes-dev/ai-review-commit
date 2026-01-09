import * as vscode from 'vscode';
import { ReviewResult } from '../ai/reviewService';

export class ReviewPanel {
    private panel?: vscode.WebviewPanel;
    private extensionUri: vscode.Uri;

    constructor(extensionUri: vscode.Uri) {
        this.extensionUri = extensionUri;
    }

    async show(review: ReviewResult): Promise<boolean> {
        return new Promise((resolve) => {
            this.panel = vscode.window.createWebviewPanel(
                'aiReviewResults',
                '🤖 AI Code Review',
                vscode.ViewColumn.Beside,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true
                }
            );

            this.panel.webview.html = this.getHtmlContent(review);

            // Handle messages from webview
            this.panel.webview.onDidReceiveMessage(
                message => {
                    switch (message.command) {
                        case 'approve':
                            resolve(true);
                            this.panel?.dispose();
                            break;
                        case 'reject':
                            resolve(false);
                            this.panel?.dispose();
                            break;
                    }
                }
            );

            // Handle panel close
            this.panel.onDidDispose(() => {
                resolve(false);
            });
        });
    }

    private getHtmlContent(review: ReviewResult): string {
        const hasErrors = review.issues.some(i => i.severity === 'error');
        const hasWarnings = review.issues.some(i => i.severity === 'warning');
        
        const statusColor = hasErrors ? '#f14c4c' : hasWarnings ? '#cca700' : '#89d185';
        const statusIcon = hasErrors ? '❌' : hasWarnings ? '⚠️' : '✅';
        const statusText = hasErrors ? 'Issues Found' : hasWarnings ? 'Warnings' : 'Approved';

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Code Review</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            padding: 20px;
            color: var(--vscode-foreground);
            background: var(--vscode-editor-background);
        }
        .header {
            border-bottom: 2px solid ${statusColor};
            padding-bottom: 15px;
            margin-bottom: 20px;
        }
        .status {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 24px;
            font-weight: bold;
            color: ${statusColor};
        }
        .summary {
            margin: 15px 0;
            padding: 15px;
            background: var(--vscode-textBlockQuote-background);
            border-left: 4px solid ${statusColor};
            border-radius: 4px;
        }
        .section {
            margin: 20px 0;
        }
        .section-title {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 10px;
            color: var(--vscode-textLink-foreground);
        }
        .issue {
            margin: 10px 0;
            padding: 12px;
            border-radius: 4px;
            border-left: 4px solid;
        }
        .issue.error {
            border-color: #f14c4c;
            background: rgba(241, 76, 76, 0.1);
        }
        .issue.warning {
            border-color: #cca700;
            background: rgba(204, 167, 0, 0.1);
        }
        .issue.info {
            border-color: #75beff;
            background: rgba(117, 190, 255, 0.1);
        }
        .issue-header {
            font-weight: bold;
            margin-bottom: 5px;
        }
        .issue-message {
            margin: 5px 0;
        }
        .suggestion {
            margin: 8px 0;
            padding: 10px;
            background: var(--vscode-textBlockQuote-background);
            border-left: 4px solid var(--vscode-textLink-foreground);
            border-radius: 4px;
        }
        .buttons {
            margin-top: 30px;
            display: flex;
            gap: 15px;
            justify-content: center;
        }
        button {
            padding: 12px 24px;
            font-size: 16px;
            font-weight: bold;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            transition: all 0.2s;
        }
        .approve-btn {
            background: #89d185;
            color: #000;
        }
        .approve-btn:hover {
            background: #75c272;
            transform: translateY(-2px);
        }
        .reject-btn {
            background: #f14c4c;
            color: #fff;
        }
        .reject-btn:hover {
            background: #e03e3e;
            transform: translateY(-2px);
        }
        .no-issues {
            text-align: center;
            padding: 30px;
            color: #89d185;
            font-size: 18px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="status">
            <span>${statusIcon}</span>
            <span>${statusText}</span>
        </div>
        <div class="summary">${review.summary}</div>
    </div>

    ${review.issues.length > 0 ? `
        <div class="section">
            <div class="section-title">📋 Issues (${review.issues.length})</div>
            ${review.issues.map(issue => `
                <div class="issue ${issue.severity}">
                    <div class="issue-header">
                        ${issue.severity === 'error' ? '🔴 Error' : issue.severity === 'warning' ? '🟡 Warning' : '🔵 Info'}
                        ${issue.file ? `- ${issue.file}${issue.line ? `:${issue.line}` : ''}` : ''}
                    </div>
                    <div class="issue-message">${issue.message}</div>
                </div>
            `).join('')}
        </div>
    ` : `
        <div class="no-issues">
            ✨ No issues found! Code looks clean.
        </div>
    `}

    ${review.suggestions.length > 0 ? `
        <div class="section">
            <div class="section-title">💡 Suggestions (${review.suggestions.length})</div>
            ${review.suggestions.map(suggestion => `
                <div class="suggestion">${suggestion}</div>
            `).join('')}
        </div>
    ` : ''}

    <div class="buttons">
        <button class="approve-btn" onclick="approve()">
            ✅ Approve & Continue
        </button>
        <button class="reject-btn" onclick="reject()">
            ❌ Fix Issues First
        </button>
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        function approve() {
            vscode.postMessage({ command: 'approve' });
        }

        function reject() {
            vscode.postMessage({ command: 'reject' });
        }
    </script>
</body>
</html>`;
    }
}

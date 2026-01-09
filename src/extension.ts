import * as vscode from 'vscode';
import { GitService } from './git/gitService';
import { ReviewService } from './ai/reviewService';
import { ReviewPanel } from './ui/reviewPanel';
import { CommitMessageGenerator } from './utils/commitMessageGenerator';

let gitService: GitService;
let reviewService: ReviewService;
let commitMessageGenerator: CommitMessageGenerator;

export function activate(context: vscode.ExtensionContext) {
    console.log('AI Review & Commit extension is now active');

    // Initialize services
    gitService = new GitService();
    reviewService = new ReviewService();
    commitMessageGenerator = new CommitMessageGenerator();

    // Register main command: Review and Commit
    const reviewAndCommitDisposable = vscode.commands.registerCommand(
        'ai-review-commit.reviewAndCommit',
        async () => {
            await reviewAndCommitWorkflow(context, true);
        }
    );

    // Register quick commit command (skip review)
    const quickCommitDisposable = vscode.commands.registerCommand(
        'ai-review-commit.quickCommit',
        async () => {
            await reviewAndCommitWorkflow(context, false);
        }
    );

    context.subscriptions.push(reviewAndCommitDisposable, quickCommitDisposable);
}

async function reviewAndCommitWorkflow(context: vscode.ExtensionContext, shouldReview: boolean) {
    try {
        // Step 1: Check if git repository exists
        const hasRepo = await gitService.hasRepository();
        if (!hasRepo) {
            vscode.window.showErrorMessage('No git repository found in workspace');
            return;
        }

        // Step 2: Get git changes
        vscode.window.showInformationMessage('🔍 Analyzing changes...');
        const changes = await gitService.getChanges();

        if (changes.length === 0) {
            vscode.window.showWarningMessage('No changes to commit');
            return;
        }

        // Step 3: Get diffs
        const diffs = await gitService.getDiffs(changes);
        
        if (diffs.length === 0) {
            vscode.window.showWarningMessage('No diffs available');
            return;
        }

        const config = vscode.workspace.getConfiguration('aiReviewCommit');
        const maxDiffSize = config.get<number>('maxDiffSize', 50000);
        
        const totalDiffSize = diffs.join('\n\n').length;
        if (totalDiffSize > maxDiffSize) {
            const proceed = await vscode.window.showWarningMessage(
                `Diff size (${totalDiffSize} chars) exceeds limit (${maxDiffSize}). Review may be incomplete.`,
                'Continue Anyway',
                'Cancel'
            );
            if (proceed !== 'Continue Anyway') {
                return;
            }
        }

        let reviewApproved = true;

        // Step 4: AI Review (if enabled)
        if (shouldReview && config.get<boolean>('autoReview', true)) {
            vscode.window.showInformationMessage('🤖 AI reviewing code...');
            
            const severity = config.get<string>('reviewSeverity', 'moderate');
            const reviewResult = await reviewService.reviewCode(diffs, severity);

            // Step 5: Show review results
            const panel = new ReviewPanel(context.extensionUri);
            reviewApproved = await panel.show(reviewResult);

            if (!reviewApproved) {
                vscode.window.showInformationMessage('Review rejected. Please fix issues and try again.');
                return;
            }
        }

        // Step 6: Generate commit message
        vscode.window.showInformationMessage('📝 Generating commit message...');
        const messageStyle = config.get<string>('commitMessageStyle', 'conventional');
        const commitMessage = await commitMessageGenerator.generate(diffs, messageStyle);

        // Step 7: Ask user to confirm/edit commit message
        const finalMessage = await vscode.window.showInputBox({
            prompt: 'Commit message (edit if needed)',
            value: commitMessage,
            validateInput: (text) => {
                return text.trim().length === 0 ? 'Commit message cannot be empty' : null;
            }
        });

        if (!finalMessage) {
            vscode.window.showInformationMessage('Commit cancelled');
            return;
        }

        // Step 8: Stage all changes
        vscode.window.showInformationMessage('📦 Staging changes...');
        await gitService.stageAll();

        // Step 9: Commit
        vscode.window.showInformationMessage('💾 Committing...');
        await gitService.commit(finalMessage);

        // Step 10: Push (if enabled)
        const autoPush = config.get<boolean>('autoPush', false);
        if (autoPush) {
            const pushConfirm = await vscode.window.showInformationMessage(
                '🚀 Push to remote?',
                'Yes',
                'No'
            );
            
            if (pushConfirm === 'Yes') {
                vscode.window.showInformationMessage('📤 Pushing...');
                await gitService.push();
                vscode.window.showInformationMessage(`✅ Committed and pushed: ${finalMessage}`);
            } else {
                vscode.window.showInformationMessage(`✅ Committed: ${finalMessage}`);
            }
        } else {
            vscode.window.showInformationMessage(`✅ Committed: ${finalMessage}`);
        }

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        vscode.window.showErrorMessage(`AI Review & Commit Error: ${errorMessage}`);
        console.error('Extension error:', error);
    }
}

export function deactivate() {
    console.log('AI Review & Commit extension is now deactivated');
}

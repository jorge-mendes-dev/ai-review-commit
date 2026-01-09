import * as vscode from 'vscode';

export class CommitMessageGenerator {
    async generate(diffs: string[], style: string = 'conventional'): Promise<string> {
        try {
            // Get available language models
            const models = await vscode.lm.selectChatModels({
                vendor: 'copilot',
                family: 'gpt-4o'
            });

            if (models.length === 0) {
                return this.getFallbackMessage(diffs);
            }

            const model = models[0];
            const prompt = this.buildPrompt(diffs, style);

            const messages = [
                vscode.LanguageModelChatMessage.User(prompt)
            ];

            const response = await model.sendRequest(messages, {}, new vscode.CancellationTokenSource().token);

            let message = '';
            for await (const chunk of response.text) {
                message += chunk;
            }

            return this.cleanMessage(message);

        } catch (error) {
            console.error('Commit message generation error:', error);
            return this.getFallbackMessage(diffs);
        }
    }

    private buildPrompt(diffs: string[], style: string): string {
        const styleInstructions = {
            conventional: `Use Conventional Commits format:
<type>(<scope>): <description>

Types: feat, fix, docs, style, refactor, test, chore, perf
Keep description under 72 characters.
Example: "feat(auth): add OAuth2 login support"`,
            
            descriptive: `Write a clear, descriptive commit message.
First line: brief summary (under 72 chars)
Optionally add details on following lines.
Example: "Add user authentication with OAuth2"`,
            
            short: `Write a brief, one-line commit message (under 50 characters).
Example: "Fix login bug"`
        };

        const instruction = styleInstructions[style as keyof typeof styleInstructions] || styleInstructions.conventional;

        return `Generate a commit message for these changes.

${instruction}

Diffs:
\`\`\`diff
${diffs.join('\n\n').substring(0, 10000)}
\`\`\`

Return ONLY the commit message, nothing else. No explanations, no markdown, just the message.`;
    }

    private cleanMessage(message: string): string {
        // Remove markdown formatting
        let cleaned = message.trim();
        
        // Remove code blocks
        cleaned = cleaned.replace(/^```.*\n/gm, '').replace(/\n```$/gm, '');
        
        // Remove quotes if the entire message is quoted
        if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
            cleaned = cleaned.slice(1, -1);
        }
        if (cleaned.startsWith("'") && cleaned.endsWith("'")) {
            cleaned = cleaned.slice(1, -1);
        }
        
        return cleaned.trim();
    }

    private getFallbackMessage(diffs: string[]): string {
        // Simple fallback: count files changed
        const fileCount = diffs.length;
        
        // Try to detect common patterns
        const hasNewFiles = diffs.some(d => d.includes('new file mode'));
        const hasDeletedFiles = diffs.some(d => d.includes('deleted file mode'));
        const hasModifications = diffs.some(d => !d.includes('new file') && !d.includes('deleted file'));
        
        if (hasNewFiles && !hasModifications && !hasDeletedFiles) {
            return `chore: add ${fileCount} new file${fileCount > 1 ? 's' : ''}`;
        }
        if (hasDeletedFiles && !hasNewFiles && !hasModifications) {
            return `chore: remove ${fileCount} file${fileCount > 1 ? 's' : ''}`;
        }
        
        return `chore: update ${fileCount} file${fileCount > 1 ? 's' : ''}`;
    }
}

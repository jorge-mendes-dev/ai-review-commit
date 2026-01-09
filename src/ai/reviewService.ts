import * as vscode from 'vscode';

export interface ReviewIssue {
    severity: 'error' | 'warning' | 'info';
    message: string;
    file?: string;
    line?: number;
}

export interface ReviewResult {
    approved: boolean;
    issues: ReviewIssue[];
    suggestions: string[];
    summary: string;
}

export class ReviewService {
    async reviewCode(diffs: string[], severity: string = 'moderate'): Promise<ReviewResult> {
        try {
            // Get available language models (Copilot)
            const models = await vscode.lm.selectChatModels({
                vendor: 'copilot',
                family: 'gpt-4o'
            });

            if (models.length === 0) {
                throw new Error('No AI model available. Please ensure GitHub Copilot is installed and activated.');
            }

            const model = models[0];

            // Prepare the review prompt
            const prompt = this.buildReviewPrompt(diffs, severity);

            const messages = [
                vscode.LanguageModelChatMessage.User(prompt)
            ];

            // Send request to AI
            const response = await model.sendRequest(messages, {}, new vscode.CancellationTokenSource().token);

            // Collect response
            let fullResponse = '';
            for await (const chunk of response.text) {
                fullResponse += chunk;
            }

            // Parse the response
            return this.parseReviewResponse(fullResponse);

        } catch (error) {
            console.error('Review error:', error);
            
            // Return a fallback response
            return {
                approved: true,
                issues: [{
                    severity: 'warning',
                    message: `AI review unavailable: ${error instanceof Error ? error.message : String(error)}`
                }],
                suggestions: ['Please review changes manually'],
                summary: 'AI review could not be completed'
            };
        }
    }

    private buildReviewPrompt(diffs: string[], severity: string): string {
        const severityInstructions = {
            strict: 'Be very thorough. Flag any potential issues, code smells, or deviations from best practices.',
            moderate: 'Focus on significant issues: bugs, security vulnerabilities, and major code quality problems.',
            lenient: 'Only flag critical bugs and security vulnerabilities. Ignore minor style issues.'
        };

        const instruction = severityInstructions[severity as keyof typeof severityInstructions] || severityInstructions.moderate;

        return `You are a code reviewer. Review the following git diffs and provide feedback.

${instruction}

Focus on:
- Bugs and logical errors
- Security vulnerabilities
- Performance issues
- Code quality and maintainability
- Best practices violations

Diffs:
\`\`\`diff
${diffs.join('\n\n')}
\`\`\`

Respond in JSON format only (no markdown, no explanations outside JSON):
{
  "approved": boolean,
  "issues": [
    {
      "severity": "error" | "warning" | "info",
      "message": "description of the issue",
      "file": "filename (if applicable)",
      "line": number (if applicable)
    }
  ],
  "suggestions": ["suggestion 1", "suggestion 2"],
  "summary": "brief overall summary"
}

If no issues found, return:
{
  "approved": true,
  "issues": [],
  "suggestions": [],
  "summary": "Code looks good!"
}`;
    }

    private parseReviewResponse(response: string): ReviewResult {
        try {
            // Remove markdown code blocks if present
            let cleanResponse = response.trim();
            if (cleanResponse.startsWith('```json')) {
                cleanResponse = cleanResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
            } else if (cleanResponse.startsWith('```')) {
                cleanResponse = cleanResponse.replace(/^```\n/, '').replace(/\n```$/, '');
            }

            const parsed = JSON.parse(cleanResponse);

            // Validate the structure
            return {
                approved: parsed.approved ?? true,
                issues: Array.isArray(parsed.issues) ? parsed.issues : [],
                suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
                summary: parsed.summary || 'Review completed'
            };
        } catch (error) {
            console.error('Failed to parse review response:', error);
            console.error('Raw response:', response);
            
            // Return a safe fallback
            return {
                approved: true,
                issues: [],
                suggestions: ['Could not parse AI response. Please review manually.'],
                summary: 'Review parsing failed'
            };
        }
    }
}

# AI Review & Commit - Copilot Instructions

## Architecture Overview

This is a VS Code extension that provides AI-powered code review and commit message generation using GitHub Copilot's Language Model API.

**Service Layer Pattern:**
- [src/extension.ts](../src/extension.ts) - Main orchestrator that coordinates the workflow
- [src/ai/reviewService.ts](../src/ai/reviewService.ts) - AI review logic using `vscode.lm` API
- [src/git/gitService.ts](../src/git/gitService.ts) - Git operations via VS Code's Git extension API
- [src/ui/reviewPanel.ts](../src/ui/reviewPanel.ts) - Webview panel for displaying review results
- [src/utils/commitMessageGenerator.ts](../src/utils/commitMessageGenerator.ts) - AI commit message generation

**Key Integration:** All AI functionality depends on GitHub Copilot being installed and activated. The extension uses `vscode.lm.selectChatModels()` to access Copilot's gpt-4o model.

## Critical Workflows

### Development Commands

```bash
# Build TypeScript (watch mode) - USE THIS during development
npm run watch

# One-time compile
npm run compile

# Lint
npm run lint

# Package extension
npm run package
```

**Important:** Always use `npm run watch` during development. The extension loads from `./out/extension.js` (compiled output), not TypeScript source.

### Testing the Extension

1. Press F5 to launch Extension Development Host
2. In the new window, open a git repository
3. Make changes to files
4. Run command: "AI Review & Commit" or use `Ctrl+Shift+R Ctrl+Shift+C`
5. Verify GitHub Copilot is installed and activated

### Main Workflow (reviewAndCommitWorkflow)

The extension follows this sequence in [src/extension.ts](../src/extension.ts#L35-L147):
1. Check git repository exists
2. Get staged/unstaged changes via VS Code Git API
3. Generate diffs for all changes
4. **AI Review** (if enabled): Send diffs to Copilot, parse JSON response
5. **Show review panel**: User approves or rejects
6. **Generate commit message**: AI creates message based on style config
7. **User edits message**: InputBox with validation
8. Stage all changes, commit, optionally push

## Project-Specific Patterns

### VS Code Git API Integration

**Never use child_process or exec to run git commands.** This extension uses VS Code's built-in Git extension API:

```typescript
// In GitService constructor
const extension = vscode.extensions.getExtension('vscode.git');
const gitApi = extension.exports.getAPI(1);
```

Access repo state via `gitApi.repositories[0].state` - see [src/git/gitService.ts](../src/git/gitService.ts#L9-L20).

### Language Model API Pattern

All AI interactions use the standardized pattern in [src/ai/reviewService.ts](../src/ai/reviewService.ts#L18-L38):

```typescript
// 1. Select model
const models = await vscode.lm.selectChatModels({
    vendor: 'copilot',
    family: 'gpt-4o'
});

// 2. Send request with cancellation token
const response = await model.sendRequest(messages, {}, 
    new vscode.CancellationTokenSource().token);

// 3. Stream response
let fullResponse = '';
for await (const chunk of response.text) {
    fullResponse += chunk;
}
```

**Critical:** Always include fallback handling when AI is unavailable (see [reviewService.ts](../src/ai/reviewService.ts#L40-L50) and [commitMessageGenerator.ts](../src/utils/commitMessageGenerator.ts#L30-L33)).

### JSON Response Parsing

AI responses expect strict JSON format. See [src/ai/reviewService.ts](../src/ai/reviewService.ts#L52-L86) for the pattern:
- Strip markdown code blocks (````json` wrappers)
- Validate structure with fallback defaults
- Log parsing failures for debugging
- Never crash on malformed responses

### Configuration Access

Settings use the `aiReviewCommit` prefix. Access via:

```typescript
const config = vscode.workspace.getConfiguration('aiReviewCommit');
const severity = config.get<string>('reviewSeverity', 'moderate');
```

See [package.json](../package.json#L60-L86) for all configuration properties.

### Webview Panel Pattern

The [ReviewPanel](../src/ui/reviewPanel.ts) uses:
- Message passing: `webview.onDidReceiveMessage()` for approve/reject actions
- Promise-based resolution: `show()` returns user decision
- Inline HTML/CSS with VS Code theme variables (`var(--vscode-*)`)

## External Dependencies

- **GitHub Copilot Extension**: Required. Extension ID: `GitHub.copilot`
- **VS Code Git Extension**: Built-in, accessed via `vscode.git` extension API
- **No npm runtime dependencies**: Extension is self-contained

## Common Pitfalls

1. **Forgetting to compile:** Changes to `.ts` files won't take effect until compiled. Use `npm run watch`.

2. **AI model not available:** Always check `models.length === 0` and provide fallback behavior.

3. **Diff size limits:** The `maxDiffSize` setting (default 50000 chars) prevents overwhelming the AI. Handle truncation gracefully in [extension.ts](../src/extension.ts#L65-L75).

4. **Git API timing:** Repository state may not be immediately available. The extension checks `hasRepository()` before proceeding.

5. **Webview disposal:** The ReviewPanel resolves its promise on disposal, defaulting to rejection if user closes panel.

## Extension Metadata

- **Main entry:** `./out/extension.js` (compiled from `src/extension.ts`)
- **Activation events:** Commands `ai-review-commit.reviewAndCommit` and `ai-review-commit.quickCommit`
- **Keybindings:** Two-step chord sequences (e.g., `Ctrl+Shift+R Ctrl+Shift+C`)
- **SCM integration:** Button appears in Source Control title bar when git provider is active

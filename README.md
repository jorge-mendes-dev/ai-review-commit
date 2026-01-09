# AI Review & Commit

AI-powered code review and commit automation for VS Code. Get intelligent code reviews before every commit and auto-generated commit messages.

## ✨ Features

- 🤖 **AI Code Review** - Automatic code review using GitHub Copilot
- 📝 **Smart Commit Messages** - Auto-generated conventional commit messages
- 🎯 **Customizable Severity** - Choose review strictness (strict, moderate, lenient)
- 🚀 **Quick Commit** - Skip review for rapid commits
- 📊 **Beautiful Review UI** - Clear presentation of issues and suggestions
- ⌨️ **Keyboard Shortcuts** - Fast workflow with custom keybindings
- ⚙️ **Highly Configurable** - Customize to your workflow

## 📋 Requirements

- VS Code version 1.85.0 or higher
- GitHub Copilot extension installed and activated
- Git repository in your workspace

## 🚀 Getting Started

### Installation

1. Install from VS Code Marketplace (coming soon)
2. Or install from VSIX: `code --install-extension ai-review-commit-0.1.0.vsix`

### Usage

#### Method 1: Command Palette
1. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
2. Type "AI Review & Commit"
3. Press Enter

#### Method 2: Keyboard Shortcut
- **Review & Commit**: `Ctrl+Shift+R Ctrl+Shift+C`
- **Quick Commit** (skip review): `Ctrl+Shift+Q Ctrl+Shift+C`

#### Method 3: SCM Panel
- Click the "AI Review & Commit" button in the Source Control panel

### Workflow

1. Make your code changes
2. Trigger AI Review & Commit
3. Review AI feedback in the popup panel
4. Choose "Approve & Continue" or "Fix Issues First"
5. Edit the auto-generated commit message (if needed)
6. Optionally push to remote

## ⚙️ Configuration

Access settings via `File > Preferences > Settings` and search for "AI Review Commit":

### Available Settings

| Setting | Default | Description |
|---------|---------|-------------|
| `aiReviewCommit.autoReview` | `true` | Automatically review code before commit |
| `aiReviewCommit.autoPush` | `false` | Automatically push after successful commit |
| `aiReviewCommit.reviewSeverity` | `moderate` | Review strictness: `strict`, `moderate`, or `lenient` |
| `aiReviewCommit.commitMessageStyle` | `conventional` | Commit message style: `conventional`, `descriptive`, or `short` |
| `aiReviewCommit.maxDiffSize` | `50000` | Maximum diff size (characters) to send to AI |

### Example Configuration

```json
{
  "aiReviewCommit.autoReview": true,
  "aiReviewCommit.reviewSeverity": "strict",
  "aiReviewCommit.commitMessageStyle": "conventional",
  "aiReviewCommit.autoPush": false
}
```

## 📖 Review Severity Levels

### Strict
- Flags all potential issues
- Checks code smells and style
- Enforces best practices
- Best for: Production code, team projects

### Moderate (Default)
- Focuses on significant issues
- Checks bugs and security
- Ignores minor style issues
- Best for: General development

### Lenient
- Only critical bugs and security
- Minimal style checking
- Fast review
- Best for: Experimental code, rapid prototyping

## 🎨 Commit Message Styles

### Conventional Commits (Default)
```
feat(auth): add OAuth2 login support
fix(api): resolve null pointer exception
docs(readme): update installation instructions
```

### Descriptive
```
Add user authentication with OAuth2
Fix null pointer exception in API handler
Update README with new installation steps
```

### Short
```
Add OAuth login
Fix API bug
Update README
```

## 🔧 Commands

| Command | Description | Shortcut |
|---------|-------------|----------|
| `AI Review & Commit` | Review code and commit | `Ctrl+Shift+R Ctrl+Shift+C` |
| `Quick AI Commit` | Skip review, just commit | `Ctrl+Shift+Q Ctrl+Shift+C` |

## 🐛 Troubleshooting

### "No AI model available" Error
- Ensure GitHub Copilot is installed and activated
- Check that you're signed in to GitHub Copilot
- Try reloading VS Code

### Review Takes Too Long
- Reduce `maxDiffSize` in settings
- Use "Quick Commit" for large changes
- Split large changes into smaller commits

### Commit Message Not Generated
- Check GitHub Copilot connection
- Fallback messages will be used if AI unavailable

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [VS Code Extension API](https://code.visualstudio.com/api)
- Powered by [GitHub Copilot](https://github.com/features/copilot)
- Inspired by the need for better code review automation

## 📮 Support

- 🐛 [Report a Bug](https://github.com/yourusername/ai-review-commit/issues)
- 💡 [Request a Feature](https://github.com/yourusername/ai-review-commit/issues)
- 📧 Contact: your.email@example.com

## 🗺️ Roadmap

- [ ] Support for multiple AI providers (OpenAI, Claude, etc.)
- [ ] Custom review rules and templates
- [ ] Team review standards sync
- [ ] CI/CD integration
- [ ] Review history and analytics
- [ ] Pre-commit hooks integration

---

**Made with ❤️ for better code quality**

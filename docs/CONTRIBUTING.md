# Contributing to GlowRush

Thank you for your interest in contributing to GlowRush! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites
- Node.js 16+
- Python 3.8+
- Git
- Code editor (VS Code recommended)

### Development Setup
1. Fork the repository
2. Clone your fork: `git clone https://github.com/yourusername/GlowRush.git`
3. Run setup: `./scripts/setup.sh` (Linux/Mac) or `scripts\setup.bat` (Windows)
4. Create a feature branch: `git checkout -b feature/your-feature-name`

## 📋 Development Guidelines

### Code Style

#### JavaScript/React
- Use ES6+ features
- Follow Airbnb style guide
- Use meaningful variable names
- Add JSDoc comments for functions
- Use TypeScript where beneficial

```javascript
/**
 * Calculate similarity score between drawing and prompt
 * @param {string} drawingData - Base64 encoded image
 * @param {string} prompt - Drawing prompt
 * @returns {Promise<number>} Similarity score (0-100)
 */
async function calculateSimilarity(drawingData, prompt) {
  // Implementation
}
```

#### Python
- Follow PEP 8 style guide
- Use type hints
- Add docstrings for functions and classes
- Use meaningful variable names

```python
def evaluate_drawing(image: np.ndarray, prompt: str) -> Dict[str, Any]:
    """
    Evaluate drawing similarity to prompt.
    
    Args:
        image: Preprocessed image array
        prompt: Target drawing prompt
        
    Returns:
        Dictionary containing similarity score and metadata
    """
    pass
```

#### CSS
- Use CSS custom properties for theming
- Follow BEM methodology for class names
- Mobile-first responsive design
- Maintain cyberpunk aesthetic consistency

```css
.game-room__canvas--active {
  border: 2px solid var(--neon-cyan);
  box-shadow: var(--glow-cyan);
}
```

### File Structure
```
src/
├── components/          # React components
│   ├── ComponentName/
│   │   ├── index.js
│   │   ├── ComponentName.css
│   │   └── ComponentName.test.js
├── hooks/              # Custom React hooks
├── utils/              # Utility functions
├── services/           # API services
└── assets/             # Static assets
```

### Commit Messages
Use conventional commit format:
```
type(scope): description

feat(canvas): add neon brush effects
fix(websocket): resolve connection timeout issue
docs(api): update endpoint documentation
style(ui): improve button hover animations
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

## 🎯 Areas for Contribution

### High Priority
- **Performance Optimization**: Canvas rendering, WebSocket efficiency
- **Mobile Experience**: Touch controls, responsive design
- **AI Model Improvements**: Better drawing recognition
- **Accessibility**: WCAG compliance, screen reader support

### Medium Priority
- **New Game Modes**: Team battles, tournaments
- **Social Features**: Friend lists, chat system
- **Customization**: Avatar creation, brush styles
- **Analytics**: Game statistics, player insights

### Low Priority
- **Internationalization**: Multi-language support
- **Themes**: Alternative visual themes
- **Sound Design**: Enhanced audio experience
- **Easter Eggs**: Hidden features and animations

## 🧪 Testing

### Frontend Testing
```bash
cd frontend
npm test                    # Run unit tests
npm run test:coverage      # Coverage report
npm run test:e2e          # End-to-end tests
```

### Backend Testing
```bash
cd backend
npm test                   # Run unit tests
npm run test:integration  # Integration tests
npm run test:load         # Load testing
```

### AI Model Testing
```bash
cd ai-model
python -m pytest tests/          # Unit tests
python -m pytest tests/integration/  # Integration tests
```

### Test Guidelines
- Write tests for new features
- Maintain >80% code coverage
- Test edge cases and error conditions
- Use descriptive test names

```javascript
describe('DrawingCanvas', () => {
  it('should emit drawing data when stroke is completed', () => {
    // Test implementation
  });
  
  it('should handle touch events on mobile devices', () => {
    // Test implementation
  });
});
```

## 🐛 Bug Reports

### Before Reporting
1. Search existing issues
2. Check if bug exists in latest version
3. Try to reproduce consistently

### Bug Report Template
```markdown
## Bug Description
Brief description of the issue

## Steps to Reproduce
1. Go to...
2. Click on...
3. See error

## Expected Behavior
What should happen

## Actual Behavior
What actually happens

## Environment
- OS: [e.g., Windows 10, macOS 12]
- Browser: [e.g., Chrome 96, Firefox 94]
- Device: [e.g., Desktop, iPhone 12]

## Additional Context
Screenshots, logs, or other relevant information
```

## 💡 Feature Requests

### Feature Request Template
```markdown
## Feature Description
Clear description of the proposed feature

## Problem Statement
What problem does this solve?

## Proposed Solution
How should this feature work?

## Alternatives Considered
Other approaches you've thought about

## Additional Context
Mockups, examples, or references
```

## 🔄 Pull Request Process

### Before Submitting
1. Ensure all tests pass
2. Update documentation if needed
3. Follow code style guidelines
4. Test on multiple browsers/devices

### PR Template
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests pass
- [ ] Manual testing completed

## Screenshots
If applicable, add screenshots

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No breaking changes (or clearly documented)
```

### Review Process
1. Automated checks must pass
2. Code review by maintainers
3. Testing in staging environment
4. Approval and merge

## 🎨 Design Contributions

### UI/UX Guidelines
- Maintain cyberpunk aesthetic
- Use established color palette
- Ensure accessibility compliance
- Test on various screen sizes

### Asset Guidelines
- SVG preferred for icons
- Optimize images for web
- Use consistent naming conventions
- Provide multiple resolutions

## 🤖 AI Model Contributions

### Model Development
- Document training procedures
- Provide evaluation metrics
- Include model versioning
- Test on diverse datasets

### Data Contributions
- Ensure data quality
- Respect privacy guidelines
- Document data sources
- Provide proper licensing

## 📚 Documentation

### Types of Documentation
- **API Documentation**: Endpoint specifications
- **User Guides**: How-to instructions
- **Developer Docs**: Technical implementation details
- **Deployment Guides**: Setup and configuration

### Documentation Standards
- Use clear, concise language
- Include code examples
- Add screenshots where helpful
- Keep up-to-date with code changes

## 🏆 Recognition

### Contributors
All contributors are recognized in:
- README.md contributors section
- Release notes
- Project website (when available)

### Contribution Levels
- **Code Contributors**: Direct code contributions
- **Documentation Contributors**: Docs, guides, tutorials
- **Community Contributors**: Issue reports, discussions, support
- **Design Contributors**: UI/UX, assets, branding

## 📞 Getting Help

### Communication Channels
- **GitHub Issues**: Bug reports, feature requests
- **GitHub Discussions**: General questions, ideas
- **Email**: [maintainer-email] for private matters

### Response Times
- **Bug Reports**: 1-3 business days
- **Feature Requests**: 1 week
- **Pull Reviews**: 2-5 business days
- **Questions**: 1-2 business days

## 📜 Code of Conduct

### Our Standards
- Be respectful and inclusive
- Welcome newcomers
- Focus on constructive feedback
- Respect different viewpoints
- Help create a positive environment

### Unacceptable Behavior
- Harassment or discrimination
- Trolling or insulting comments
- Personal attacks
- Publishing private information
- Inappropriate content

### Enforcement
Violations may result in:
1. Warning
2. Temporary ban
3. Permanent ban

Report issues to [maintainer-email]

## 🎯 Roadmap

### Version 1.1
- [ ] Mobile app (React Native)
- [ ] Tournament mode
- [ ] Enhanced AI models
- [ ] Performance optimizations

### Version 1.2
- [ ] Team gameplay
- [ ] Custom room themes
- [ ] Advanced analytics
- [ ] Social features

### Version 2.0
- [ ] 3D drawing mode
- [ ] VR support
- [ ] Machine learning improvements
- [ ] Global leaderboards

## 📄 License

By contributing to GlowRush, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to GlowRush! Together, we're building the future of multiplayer drawing games. ⚡🎨

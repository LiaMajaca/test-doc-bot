#!/usr/bin/env node
/**
 * Next-Gen Testing Documentation Bot
 * Analyzes codebases and generates comprehensive testing documentation
 * Built for hackathons - no API keys required!
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class TestDocBot {
  constructor() {
    this.projectData = {
      structure: {},
      testFrameworks: [],
      cicd: {},
      architecture: {},
      performance: {},
      security: {},
      dependencies: {},
      metrics: {}
    };
  }

  // Main analysis function
  async analyzeRepository(repoPath, options = {}) {
    console.log('🚀 Starting Next-Gen Testing Analysis...\n');
    
    if (!fs.existsSync(repoPath)) {
      throw new Error(`Repository path ${repoPath} does not exist`);
    }

    // Step 1: Scan project structure
    this.scanProjectStructure(repoPath);
    
    // Step 2: Detect testing frameworks and tools
    this.detectTestingFrameworks(repoPath);
    
    // Step 3: Analyze CI/CD pipelines
    this.analyzeCICD(repoPath);
    
    // Step 4: Map architecture for testing
    this.analyzeArchitecture(repoPath);
    
    // Step 5: Assess performance testing setup
    this.analyzePerformanceTesting(repoPath);
    
    // Step 6: Check security testing
    this.analyzeSecurityTesting(repoPath);
    
    // Step 7: Generate comprehensive documentation
    const documentation = this.generateDocumentation(options);
    
    // Step 8: Save documentation files
    this.saveDocumentation(repoPath, documentation, options);
    
    console.log('✅ Analysis complete! Documentation generated.\n');
    return documentation;
  }

  scanProjectStructure(repoPath) {
    console.log('📁 Scanning project structure...');
    
    const ignoreDirs = ['.git', 'node_modules', 'dist', 'build', '__pycache__', 'target', 'vendor'];
    
    const scanDir = (dir, depth = 0) => {
      if (depth > 4) return {}; // Limit depth
      
      const structure = {};
      
      try {
        const items = fs.readdirSync(dir);
        
        for (const item of items) {
          if (ignoreDirs.includes(item)) continue;
          
          const fullPath = path.join(dir, item);
          const stat = fs.statSync(fullPath);
          
          if (stat.isDirectory()) {
            structure[item] = scanDir(fullPath, depth + 1);
          } else {
            const ext = path.extname(item);
            if (!structure._files) structure._files = [];
            structure._files.push({
              name: item,
              ext,
              size: stat.size,
              isTest: this.isTestFile(item),
              isConfig: this.isConfigFile(item)
            });
          }
        }
      } catch (err) {
        // Skip directories we can't read
      }
      
      return structure;
    };

    this.projectData.structure = scanDir(repoPath);
    
    // Extract project info
    this.extractProjectInfo(repoPath);
  }

  extractProjectInfo(repoPath) {
    const packageJsonPath = path.join(repoPath, 'package.json');
    const requirementsPath = path.join(repoPath, 'requirements.txt');
    const goModPath = path.join(repoPath, 'go.mod');
    const cargoPath = path.join(repoPath, 'Cargo.toml');

    if (fs.existsSync(packageJsonPath)) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        this.projectData.dependencies = {
          type: 'npm',
          production: packageJson.dependencies || {},
          development: packageJson.devDependencies || {},
          scripts: packageJson.scripts || {},
          name: packageJson.name,
          description: packageJson.description
        };
      } catch (err) {
        console.log('⚠️  Could not parse package.json');
      }
    } else if (fs.existsSync(requirementsPath)) {
      this.projectData.dependencies.type = 'python';
    } else if (fs.existsSync(goModPath)) {
      this.projectData.dependencies.type = 'go';
    } else if (fs.existsSync(cargoPath)) {
      this.projectData.dependencies.type = 'rust';
    }
  }

  isTestFile(filename) {
    const testPatterns = [
      /\.test\./i,
      /\.spec\./i,
      /_test\./i,
      /test_.*\.py$/i,
      /.*_test\.go$/i,
      /.*Test\.java$/i,
      /.*_spec\.rb$/i
    ];
    
    return testPatterns.some(pattern => pattern.test(filename));
  }

  isConfigFile(filename) {
    const configFiles = [
      'jest.config.js', 'vitest.config.js', 'cypress.config.js',
      'pytest.ini', 'tox.ini', 'phpunit.xml',
      '.github/workflows', 'gitlab-ci.yml', 'Jenkinsfile',
      'docker-compose.yml', 'Dockerfile',
      'k6.config.js', 'artillery.yml'
    ];
    
    return configFiles.some(config => filename.includes(config));
  }

  detectTestingFrameworks(repoPath) {
    console.log('🧪 Detecting testing frameworks...');
    
    const frameworks = {
      // JavaScript/TypeScript
      jest: ['jest', '@jest'],
      cypress: ['cypress'],
      playwright: ['playwright', '@playwright'],
      vitest: ['vitest'],
      mocha: ['mocha'],
      jasmine: ['jasmine'],
      
      // Python
      pytest: ['pytest'],
      unittest: ['unittest'],
      nose: ['nose'],
      
      // Java
      junit: ['junit'],
      testng: ['testng'],
      
      // Go
      gotest: ['testing'],
      
      // Performance Testing
      k6: ['k6'],
      artillery: ['artillery'],
      jmeter: ['jmeter'],
      
      // Security Testing
      sonarqube: ['sonar'],
      snyk: ['snyk'],
      owasp: ['owasp']
    };

    const deps = this.projectData.dependencies;
    const allDeps = { ...deps.production, ...deps.development };
    
    for (const [framework, packages] of Object.entries(frameworks)) {
      for (const pkg of packages) {
        if (Object.keys(allDeps).some(dep => dep.includes(pkg))) {
          this.projectData.testFrameworks.push({
            name: framework,
            type: this.getFrameworkType(framework),
            detected: true,
            package: pkg
          });
        }
      }
    }

    // Check for config files
    this.detectConfigBasedFrameworks(repoPath);
  }

  detectConfigBasedFrameworks(repoPath) {
    const configFiles = {
      'cypress.config.js': 'cypress',
      'playwright.config.js': 'playwright',
      'jest.config.js': 'jest',
      'vitest.config.ts': 'vitest',
      'pytest.ini': 'pytest',
      'phpunit.xml': 'phpunit',
      'karma.conf.js': 'karma'
    };

    for (const [file, framework] of Object.entries(configFiles)) {
      if (fs.existsSync(path.join(repoPath, file))) {
        if (!this.projectData.testFrameworks.find(f => f.name === framework)) {
          this.projectData.testFrameworks.push({
            name: framework,
            type: this.getFrameworkType(framework),
            detected: true,
            configFile: file
          });
        }
      }
    }
  }

  getFrameworkType(framework) {
    const types = {
      jest: 'unit',
      vitest: 'unit',
      pytest: 'unit',
      cypress: 'e2e',
      playwright: 'e2e',
      k6: 'performance',
      artillery: 'performance',
      snyk: 'security',
      sonar: 'security'
    };
    
    return types[framework] || 'testing';
  }

  analyzeCICD(repoPath) {
    console.log('🔄 Analyzing CI/CD pipelines...');
    
    const cicdConfigs = {
      '.github/workflows': 'github-actions',
      '.gitlab-ci.yml': 'gitlab',
      'Jenkinsfile': 'jenkins',
      '.circleci/config.yml': 'circleci',
      '.travis.yml': 'travis',
      'azure-pipelines.yml': 'azure'
    };

    for (const [file, platform] of Object.entries(cicdConfigs)) {
      const fullPath = path.join(repoPath, file);
      if (fs.existsSync(fullPath)) {
        this.projectData.cicd[platform] = {
          detected: true,
          configPath: file,
          hasTestSteps: this.analyzeForTestSteps(fullPath)
        };
      }
    }
  }

  analyzeForTestSteps(configPath) {
    try {
      const content = fs.readFileSync(configPath, 'utf8');
      const testKeywords = ['test', 'npm test', 'pytest', 'go test', 'mvn test', 'coverage'];
      return testKeywords.some(keyword => content.includes(keyword));
    } catch (err) {
      return false;
    }
  }

  analyzeArchitecture(repoPath) {
    console.log('🏗️  Analyzing architecture for testing...');
    
    // Check for microservices indicators
    if (fs.existsSync(path.join(repoPath, 'docker-compose.yml'))) {
      this.projectData.architecture.microservices = true;
      this.projectData.architecture.containerized = true;
    }

    // Check for API documentation
    const apiFiles = ['swagger.json', 'openapi.yml', 'api-docs.json'];
    this.projectData.architecture.hasAPI = apiFiles.some(file => 
      fs.existsSync(path.join(repoPath, file))
    );

    // Database detection
    const deps = this.projectData.dependencies;
    const allDeps = { ...deps.production, ...deps.development };
    const dbPackages = ['mongoose', 'sequelize', 'prisma', 'typeorm', 'sqlalchemy'];
    this.projectData.architecture.hasDatabase = dbPackages.some(pkg => 
      Object.keys(allDeps).some(dep => dep.includes(pkg))
    );
  }

  analyzePerformanceTesting(repoPath) {
    console.log('⚡ Analyzing performance testing setup...');
    
    const performanceTools = {
      k6: 'Load Testing',
      artillery: 'Load Testing', 
      jmeter: 'Load Testing',
      lighthouse: 'Web Performance',
      'web-vitals': 'Core Web Vitals'
    };

    const deps = this.projectData.dependencies;
    const allDeps = { ...deps.production, ...deps.development };

    for (const [tool, category] of Object.entries(performanceTools)) {
      if (Object.keys(allDeps).some(dep => dep.includes(tool))) {
        if (!this.projectData.performance.tools) this.projectData.performance.tools = [];
        this.projectData.performance.tools.push({ name: tool, category });
      }
    }

    // Check for performance config files
    const perfConfigFiles = ['k6.config.js', 'artillery.yml', 'lighthouse.json'];
    this.projectData.performance.hasConfig = perfConfigFiles.some(file =>
      fs.existsSync(path.join(repoPath, file))
    );
  }

  analyzeSecurityTesting(repoPath) {
    console.log('🔒 Analyzing security testing...');
    
    const securityTools = {
      snyk: 'Vulnerability Scanning',
      sonar: 'Static Analysis',
      eslint: 'Code Quality',
      bandit: 'Python Security',
      brakeman: 'Rails Security',
      gosec: 'Go Security'
    };

    const deps = this.projectData.dependencies;
    const allDeps = { ...deps.production, ...deps.development };

    for (const [tool, category] of Object.entries(securityTools)) {
      if (Object.keys(allDeps).some(dep => dep.includes(tool))) {
        if (!this.projectData.security.tools) this.projectData.security.tools = [];
        this.projectData.security.tools.push({ name: tool, category });
      }
    }

    // Check for security config files
    const secConfigFiles = ['.snyk', 'sonar-project.properties', 'security.md'];
    this.projectData.security.hasConfig = secConfigFiles.some(file =>
      fs.existsSync(path.join(repoPath, file))
    );
  }

  generateDocumentation(options) {
    console.log('📝 Generating comprehensive testing documentation...');
    
    const docs = {
      readme: this.generateREADME(options),
      testStrategy: this.generateTestStrategy(),
      devopsGuide: this.generateDevOpsGuide(),
      performanceGuide: this.generatePerformanceGuide(),
      securityGuide: this.generateSecurityGuide()
    };

    return docs;
  }

  generateREADME(options) {
    const data = this.projectData;
    const projectName = data.dependencies.name || 'Project';
    const description = data.dependencies.description || 'A modern application with comprehensive testing';

    return `# ${projectName}

${description}

## 🚀 Quick Start

\`\`\`bash
# Install dependencies
${this.getInstallCommand()}

# Run tests
${this.getTestCommand()}
\`\`\`

## 🧪 Testing Strategy

### Detected Testing Frameworks
${this.formatTestFrameworks()}

### Test Architecture
${this.formatTestArchitecture()}

## 🔄 DevOps Integration

### CI/CD Platforms
${this.formatCICD()}

### Quality Gates
${this.formatQualityGates()}

## ⚡ Performance Testing

${this.formatPerformanceTesting()}

## 🔒 Security Testing

${this.formatSecurityTesting()}

## 📊 Project Metrics

${this.formatProjectMetrics()}

## 🏗️ Architecture Overview

${this.formatArchitecture()}

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: \`git checkout -b feature/amazing-feature\`
3. Run tests: \`${this.getTestCommand()}\`
4. Commit changes: \`git commit -m 'Add amazing feature'\`
5. Push to branch: \`git push origin feature/amazing-feature\`
6. Open a Pull Request

## 📋 Testing Checklist

- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] E2E tests pass (if applicable)
- [ ] Performance benchmarks met
- [ ] Security scans clean
- [ ] Code coverage above 80%

---

*Generated by Next-Gen Testing Documentation Bot 🤖*
`;
  }

  getInstallCommand() {
    const type = this.projectData.dependencies.type;
    const commands = {
      npm: 'npm install',
      python: 'pip install -r requirements.txt',
      go: 'go mod download',
      rust: 'cargo build'
    };
    return commands[type] || 'npm install';
  }

  getTestCommand() {
    const scripts = this.projectData.dependencies.scripts || {};
    if (scripts.test) return 'npm test';
    
    const type = this.projectData.dependencies.type;
    const commands = {
      npm: 'npm test',
      python: 'pytest',
      go: 'go test ./...',
      rust: 'cargo test'
    };
    return commands[type] || 'npm test';
  }

  formatTestFrameworks() {
    if (this.projectData.testFrameworks.length === 0) {
      return '> ⚠️ No testing frameworks detected. Consider adding automated tests!';
    }

    return this.projectData.testFrameworks.map(framework => {
      const emoji = {
        unit: '🧪',
        e2e: '🎭',
        performance: '⚡',
        security: '🔒'
      };
      
      return `- ${emoji[framework.type] || '✅'} **${framework.name}** (${framework.type})`;
    }).join('\n');
  }

  formatTestArchitecture() {
    const hasUnit = this.projectData.testFrameworks.some(f => f.type === 'unit');
    const hasE2E = this.projectData.testFrameworks.some(f => f.type === 'e2e');
    const hasPerf = this.projectData.testFrameworks.some(f => f.type === 'performance');

    let pyramid = '```\n';
    pyramid += hasE2E ? '    🎭 E2E Tests\n' : '    ❌ E2E Tests (Missing)\n';
    pyramid += '   ---------------\n';
    pyramid += '  🔗 Integration Tests\n';
    pyramid += ' ---------------------\n';
    pyramid += hasUnit ? '🧪 Unit Tests (Found)\n' : '❌ Unit Tests (Missing)\n';
    pyramid += '```\n';

    return pyramid + (hasPerf ? '\n⚡ Performance testing detected!' : '');
  }

  formatCICD() {
    const platforms = Object.keys(this.projectData.cicd);
    if (platforms.length === 0) {
      return '> ⚠️ No CI/CD detected. Consider adding automated pipelines!';
    }

    return platforms.map(platform => {
      const config = this.projectData.cicd[platform];
      const testStatus = config.hasTestSteps ? '✅ Tests integrated' : '⚠️ No test steps found';
      return `- **${platform}** - ${testStatus}`;
    }).join('\n');
  }

  formatQualityGates() {
    const gates = [];
    
    if (this.projectData.testFrameworks.length > 0) {
      gates.push('✅ Automated Testing');
    }
    
    if (this.projectData.security.tools && this.projectData.security.tools.length > 0) {
      gates.push('✅ Security Scanning');
    }
    
    if (this.projectData.performance.tools && this.projectData.performance.tools.length > 0) {
      gates.push('✅ Performance Testing');
    }

    if (gates.length === 0) {
      return '> ⚠️ No automated quality gates detected. Consider adding quality checks!';
    }

    return gates.join('\n');
  }

  formatPerformanceTesting() {
    if (!this.projectData.performance.tools || this.projectData.performance.tools.length === 0) {
      return `> ⚠️ No performance testing tools detected.
> 
> **Recommendations:**
> - Add \`k6\` for load testing
> - Use \`lighthouse\` for web performance
> - Implement Core Web Vitals monitoring`;
    }

    return this.projectData.performance.tools.map(tool => 
      `- **${tool.name}** - ${tool.category}`
    ).join('\n');
  }

  formatSecurityTesting() {
    if (!this.projectData.security.tools || this.projectData.security.tools.length === 0) {
      return `> ⚠️ No security testing tools detected.
> 
> **Recommendations:**
> - Add \`snyk\` for vulnerability scanning
> - Use \`sonar\` for static analysis
> - Implement SAST/DAST in CI/CD`;
    }

    return this.projectData.security.tools.map(tool => 
      `- **${tool.name}** - ${tool.category}`
    ).join('\n');
  }

  formatProjectMetrics() {
    const totalFiles = this.countFiles(this.projectData.structure);
    const testFiles = this.countTestFiles(this.projectData.structure);
    const testCoverage = totalFiles > 0 ? Math.round((testFiles / totalFiles) * 100) : 0;

    return `- **Total Files**: ${totalFiles}
- **Test Files**: ${testFiles}
- **Test Coverage**: ${testCoverage}% (estimated)
- **Testing Frameworks**: ${this.projectData.testFrameworks.length}
- **CI/CD Integration**: ${Object.keys(this.projectData.cicd).length > 0 ? '✅' : '❌'}`;
  }

  formatArchitecture() {
    const arch = this.projectData.architecture;
    const features = [];

    if (arch.microservices) features.push('🐳 Microservices');
    if (arch.containerized) features.push('📦 Containerized');
    if (arch.hasAPI) features.push('🔌 API Endpoints');
    if (arch.hasDatabase) features.push('🗃️ Database Integration');

    if (features.length === 0) {
      return '> 📱 Monolithic application architecture';
    }

    return features.join('\n');
  }

  countFiles(structure, count = 0) {
    if (structure._files) {
      count += structure._files.length;
    }

    for (const [key, value] of Object.entries(structure)) {
      if (key !== '_files' && typeof value === 'object') {
        count = this.countFiles(value, count);
      }
    }

    return count;
  }

  countTestFiles(structure, count = 0) {
    if (structure._files) {
      count += structure._files.filter(file => file.isTest).length;
    }

    for (const [key, value] of Object.entries(structure)) {
      if (key !== '_files' && typeof value === 'object') {
        count = this.countTestFiles(value, count);
      }
    }

    return count;
  }

  generateTestStrategy() {
    return `# Testing Strategy

## Test Automation Pyramid

### Unit Tests (Foundation)
- **Framework**: ${this.getRecommendedUnitFramework()}
- **Coverage Target**: 80%+
- **Execution**: On every commit

### Integration Tests (Middle Layer)  
- **Focus**: API endpoints, database operations
- **Tools**: Supertest, TestContainers
- **Environment**: Staging

### End-to-End Tests (Top Layer)
- **Framework**: ${this.getRecommendedE2EFramework()}
- **Coverage**: Critical user journeys
- **Execution**: Before deployment

## AI-Powered Testing Recommendations

${this.generateAITestingRecommendations()}

## Data-Driven Testing

${this.generateDataTestingStrategy()}
`;
  }

  getRecommendedUnitFramework() {
    const type = this.projectData.dependencies.type;
    const recommendations = {
      npm: 'Jest + Testing Library',
      python: 'pytest + pytest-cov',
      go: 'Go testing + testify',
      rust: 'Rust built-in testing'
    };
    return recommendations[type] || 'Jest';
  }

  getRecommendedE2EFramework() {
    const hasPlaywright = this.projectData.testFrameworks.find(f => f.name === 'playwright');
    const hasCypress = this.projectData.testFrameworks.find(f => f.name === 'cypress');
    
    if (hasPlaywright) return 'Playwright (detected)';
    if (hasCypress) return 'Cypress (detected)';
    return 'Playwright (recommended)';
  }

  generateAITestingRecommendations() {
    const recommendations = [];
    
    if (this.projectData.architecture.hasAPI) {
      recommendations.push('- **Contract Testing**: Use Pact for API contract validation');
    }
    
    if (this.projectData.architecture.hasDatabase) {
      recommendations.push('- **Data Testing**: Implement schema validation and data quality checks');
    }
    
    if (this.projectData.architecture.microservices) {
      recommendations.push('- **Chaos Testing**: Add chaos engineering for resilience testing');
    }

    return recommendations.length > 0 ? recommendations.join('\n') : '- Implement visual regression testing\n- Add mutation testing for test quality';
  }

  generateDataTestingStrategy() {
    if (!this.projectData.architecture.hasDatabase) {
      return '> No database detected - consider adding data validation tests if applicable';
    }

    return `- **Schema Validation**: Test database migrations and schema changes
- **Data Quality**: Validate data integrity and constraints
- **Test Data Management**: Use factories and fixtures for consistent test data
- **Privacy Compliance**: Ensure test data doesn't contain PII`;
  }

  generateDevOpsGuide() {
    return `# DevOps Testing Integration

## Current CI/CD Setup

${this.formatCICD()}

## Recommended Pipeline Structure

\`\`\`yaml
stages:
  - lint-and-format
  - unit-tests
  - integration-tests
  - security-scan
  - performance-tests
  - e2e-tests
  - deploy-staging
  - smoke-tests
  - deploy-production
\`\`\`

## Quality Gates

${this.formatQualityGates()}

## Monitoring & Observability

- **Test Results**: Integrate with test reporting tools
- **Performance Metrics**: Monitor test execution times
- **Flaky Test Detection**: Track and fix unreliable tests
- **Coverage Trends**: Monitor coverage over time
`;
  }

  generatePerformanceGuide() {
    return `# Performance Engineering Excellence

## Current Setup

${this.formatPerformanceTesting()}

## Performance Testing Strategy

### Load Testing
- **Tool**: k6 or Artillery
- **Scenarios**: Normal load, peak load, stress testing
- **Metrics**: Response time, throughput, error rate

### Web Performance
- **Tool**: Lighthouse CI
- **Metrics**: Core Web Vitals, Performance Score
- **Thresholds**: LCP < 2.5s, FID < 100ms, CLS < 0.1

### API Performance
- **Response Time**: < 200ms for critical endpoints
- **Throughput**: Handle expected concurrent users
- **Reliability**: 99.9% uptime SLA

## Continuous Performance Testing

\`\`\`bash
# Example k6 test integration
k6 run --vus 50 --duration 30s performance-tests/load-test.js
\`\`\`
`;
  }

  generateSecurityGuide() {
    return `# Security Testing Transformation

## Current Security Tools

${this.formatSecurityTesting()}

## Security Testing Framework

### Static Analysis (SAST)
- **Tools**: SonarQube, ESLint security rules
- **Integration**: Pre-commit hooks, CI pipeline
- **Coverage**: Code quality, security vulnerabilities

### Dynamic Analysis (DAST)
- **Tools**: OWASP ZAP, Burp Suite
- **Target**: Running applications
- **Automation**: Integrated in staging environment

### Dependency Scanning
- **Tools**: Snyk, npm audit, safety (Python)
- **Schedule**: Daily scans, PR checks
- **Action**: Auto-create tickets for high-severity issues

### Container Security
- **Image Scanning**: Trivy, Clair
- **Runtime Security**: Falco
- **Compliance**: CIS benchmarks

## Security Testing Checklist

- [ ] Input validation tests
- [ ] Authentication bypass tests  
- [ ] Authorization tests
- [ ] SQL injection tests
- [ ] XSS vulnerability tests
- [ ] CSRF protection tests
- [ ] SSL/TLS configuration tests
`;
  }

  saveDocumentation(repoPath, documentation, options) {
    const outputDir = options.output || repoPath;
    
    // Save main README
    fs.writeFileSync(
      path.join(outputDir, 'README.md'), 
      documentation.readme
    );

    // Save additional documentation files
    if (options.comprehensive) {
      fs.writeFileSync(
        path.join(outputDir, 'TESTING_STRATEGY.md'), 
        documentation.testStrategy
      );
      
      fs.writeFileSync(
        path.join(outputDir, 'DEVOPS_GUIDE.md'), 
        documentation.devopsGuide
      );
      
      fs.writeFileSync(
        path.join(outputDir, 'PERFORMANCE_GUIDE.md'), 
        documentation.performanceGuide
      );
      
      fs.writeFileSync(
        path.join(outputDir, 'SECURITY_GUIDE.md'), 
        documentation.securityGuide
      );
    }

    // Generate project analysis JSON
    if (options.json) {
      fs.writeFileSync(
        path.join(outputDir, 'project-analysis.json'),
        JSON.stringify(this.projectData, null, 2)
      );
    }
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args.includes('--help')) {
    console.log(`
🤖 Next-Gen Testing Documentation Bot

USAGE:
  node test-doc-bot.js <repository-path> [options]

OPTIONS:
  --comprehensive     Generate all documentation files
  --output <dir>      Output directory (default: repository root)
  --json             Generate project analysis JSON
  --theme <theme>     Documentation theme (basic|comprehensive|hackathon)
  --help             Show this help message

EXAMPLES:
  # Basic documentation
  node test-doc-bot.js ./my-project

  # Comprehensive analysis
  node test-doc-bot.js ./my-project --comprehensive --json

  # Custom output directory  
  node test-doc-bot.js ./my-project --output ./docs

  # Hackathon-ready documentation
  node test-doc-bot.js ./my-project --theme hackathon --comprehensive

THEMES:
  basic         - README.md only
  comprehensive - All documentation files
  hackathon     - Demo-optimized documentation
    `);
    return;
  }

  const repoPath = args[0];
  const options = {
    comprehensive: args.includes('--comprehensive'),
    json: args.includes('--json'),
    output: args.includes('--output') ? args[args.indexOf('--output') + 1] : null,
    theme: args.includes('--theme') ? args[args.indexOf('--theme') + 1] : 'basic'
  };

  try {
    const bot = new TestDocBot();
    await bot.analyzeRepository(repoPath, options);
    
    console.log('🎉 Documentation generated successfully!');
    console.log('📁 Files created:');
    console.log('   - README.md');
    
    if (options.comprehensive) {
      console.log('   - TESTING_STRATEGY.md');
      console.log('   - DEVOPS_GUIDE.md');
      console.log('   - PERFORMANCE_GUIDE.md');
      console.log('   - SECURITY_GUIDE.md');
    }
    
    if (options.json) {
      console.log('   - project-analysis.json');
    }
    
    console.log('\n✨ Ready for your hackathon demo!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Export for use as module
if (require.main === module) {
  main();
} else {
  module.exports = TestDocBot;
}
#!/bin/bash

# 🧪 Trustfun Test Runner Script
# This script runs comprehensive tests for the entire Trustfun project

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test configuration
TEST_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$TEST_DIR")"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
REPORT_DIR="$TEST_DIR/reports"
LOG_FILE="$REPORT_DIR/test-run-$TIMESTAMP.log"

# Create reports directory
mkdir -p "$REPORT_DIR"

echo -e "${BLUE}🧪 Trustfun Comprehensive Test Suite${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo "Test Directory: $TEST_DIR"
echo "Project Root: $PROJECT_ROOT"
echo "Report Directory: $REPORT_DIR"
echo "Log File: $LOG_FILE"
echo ""

# Function to log messages
log() {
    echo -e "$1" | tee -a "$LOG_FILE"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to install dependencies
install_dependencies() {
    log "${YELLOW}📦 Installing test dependencies...${NC}"
    
    if [ ! -f "$TEST_DIR/node_modules/.bin/chai" ]; then
        cd "$TEST_DIR"
        npm install
        cd "$PROJECT_ROOT"
    else
        log "${GREEN}✅ Dependencies already installed${NC}"
    fi
}

# Function to run quick tests
run_quick_tests() {
    log "${BLUE}⚡ Running Quick Tests (Critical Tests Only)...${NC}"
    cd "$TEST_DIR"
    npm run test:quick
    cd "$PROJECT_ROOT"
}

# Function to run comprehensive tests
run_comprehensive_tests() {
    log "${BLUE}🚀 Running Comprehensive Test Suite...${NC}"
    cd "$TEST_DIR"
    npm test
    cd "$PROJECT_ROOT"
}

# Function to run specific test category
run_category_tests() {
    local category=$1
    log "${BLUE}🔍 Running $category Tests...${NC}"
    cd "$TEST_DIR"
    npm run "test:$category"
    cd "$PROJECT_ROOT"
}

# Function to run smart contract tests
run_smart_contract_tests() {
    log "${BLUE}🔗 Running Smart Contract Tests...${NC}"
    
    # Check if Anchor is installed
    if ! command_exists anchor; then
        log "${RED}❌ Anchor CLI not found. Please install Anchor first.${NC}"
        log "Installation: https://book.anchor-lang.com/getting_started/installation.html"
        return 1
    fi
    
    # Run Anchor tests
    cd "$PROJECT_ROOT/programs/Trustfun"
    anchor test --skip-lint
    cd "$PROJECT_ROOT"
}

# Function to run backend tests
run_backend_tests() {
    log "${BLUE}⚙️ Running Backend Tests...${NC}"
    
    # Check if backend dependencies are installed
    if [ ! -f "$PROJECT_ROOT/backend/node_modules/.bin/mocha" ]; then
        log "${YELLOW}📦 Installing backend dependencies...${NC}"
        cd "$PROJECT_ROOT/backend"
        npm install
        cd "$PROJECT_ROOT"
    fi
    
    # Run backend tests
    cd "$PROJECT_ROOT/backend"
    npm run test:integration:all
    cd "$PROJECT_ROOT"
}

# Function to run frontend tests
run_frontend_tests() {
    log "${BLUE}🎨 Running Frontend Tests...${NC}"
    
    # Check if frontend dependencies are installed
    if [ ! -f "$PROJECT_ROOT/frontend/node_modules/.bin/vitest" ]; then
        log "${YELLOW}📦 Installing frontend dependencies...${NC}"
        cd "$PROJECT_ROOT/frontend"
        npm install
        cd "$PROJECT_ROOT"
    fi
    
    # Run frontend tests
    cd "$PROJECT_ROOT/frontend"
    npm test
    cd "$PROJECT_ROOT"
}

# Function to generate test report
generate_report() {
    log "${BLUE}📊 Generating Test Report...${NC}"
    
    if [ -f "$TEST_DIR/test-results.json" ]; then
        # Convert JSON to HTML report
        cat > "$REPORT_DIR/test-report-$TIMESTAMP.html" << EOF
<!DOCTYPE html>
<html>
<head>
    <title>Trustfun Test Report - $TIMESTAMP</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f0f0f0; padding: 20px; border-radius: 5px; }
        .summary { margin: 20px 0; }
        .category { margin: 10px 0; padding: 10px; border-left: 4px solid #007cba; }
        .passed { color: green; }
        .failed { color: red; }
        .stats { display: flex; gap: 20px; }
        .stat { padding: 10px; background: #f9f9f9; border-radius: 3px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🧪 Trustfun Test Report</h1>
        <p>Generated: $(date)</p>
        <p>Test Suite: Comprehensive Project Test</p>
    </div>
    
    <div class="summary">
        <h2>Test Summary</h2>
        <div class="stats">
            <div class="stat">
                <strong>Total Tests:</strong> <span id="total">Loading...</span>
            </div>
            <div class="stat">
                <strong>Passed:</strong> <span id="passed" class="passed">Loading...</span>
            </div>
            <div class="stat">
                <strong>Failed:</strong> <span id="failed" class="failed">Loading...</span>
            </div>
            <div class="stat">
                <strong>Success Rate:</strong> <span id="successRate">Loading...</span>
            </div>
        </div>
    </div>
    
    <div id="categories">
        <h2>Category Breakdown</h2>
        <!-- Categories will be populated by JavaScript -->
    </div>
    
    <script>
        // Load and display test results
        fetch('../test-results.json')
            .then(response => response.json())
            .then(data => {
                document.getElementById('total').textContent = data.summary.total;
                document.getElementById('passed').textContent = data.summary.passed;
                document.getElementById('failed').textContent = data.summary.failed;
                document.getElementById('successRate').textContent = 
                    ((data.summary.passed / data.summary.total) * 100).toFixed(2) + '%';
                
                // Display categories
                const categoriesDiv = document.getElementById('categories');
                Object.entries(data.categoryStats).forEach(([category, stats]) => {
                    const successRate = ((stats.passed / stats.total) * 100).toFixed(2);
                    const categoryDiv = document.createElement('div');
                    categoryDiv.className = 'category';
                    categoryDiv.innerHTML = \`
                        <h3>\${category}</h3>
                        <p>Passed: \${stats.passed} | Failed: \${stats.failed} | Total: \${stats.total}</p>
                        <p>Success Rate: <span class="\${stats.failed > 0 ? 'failed' : 'passed'}">\${successRate}%</span></p>
                    \`;
                    categoriesDiv.appendChild(categoryDiv);
                });
            })
            .catch(error => {
                console.error('Error loading test results:', error);
                document.body.innerHTML += '<p style="color: red;">Error loading test results</p>';
            });
    </script>
</body>
</html>
EOF
        
        log "${GREEN}✅ HTML report generated: $REPORT_DIR/test-report-$TIMESTAMP.html${NC}"
    else
        log "${YELLOW}⚠️ No test results found. Run tests first.${NC}"
    fi
}

# Function to show help
show_help() {
    echo "Usage: $0 [OPTION]"
    echo ""
    echo "Options:"
    echo "  quick              Run quick tests (critical tests only)"
    echo "  comprehensive      Run full comprehensive test suite"
    echo "  smart-contract     Run smart contract tests only"
    echo "  backend            Run backend tests only"
    echo "  frontend           Run frontend tests only"
    echo "  integration        Run integration tests only"
    echo "  security           Run security tests only"
    echo "  performance        Run performance tests only"
    echo "  e2e                Run end-to-end tests only"
    echo "  report             Generate test report"
    echo "  all                Run all tests (default)"
    echo "  help               Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 quick           # Run quick tests"
    echo "  $0 smart-contract  # Run smart contract tests"
    echo "  $0 all             # Run all tests"
}

# Main execution
main() {
    case "${1:-all}" in
        "quick")
            install_dependencies
            run_quick_tests
            ;;
        "comprehensive")
            install_dependencies
            run_comprehensive_tests
            ;;
        "smart-contract")
            run_smart_contract_tests
            ;;
        "backend")
            run_backend_tests
            ;;
        "frontend")
            run_frontend_tests
            ;;
        "integration"|"security"|"performance"|"e2e")
            install_dependencies
            run_category_tests "$1"
            ;;
        "report")
            generate_report
            ;;
        "all")
            install_dependencies
            log "${BLUE}🚀 Running ALL Tests...${NC}"
            run_quick_tests
            run_smart_contract_tests
            run_backend_tests
            run_frontend_tests
            run_comprehensive_tests
            generate_report
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            log "${RED}❌ Unknown option: $1${NC}"
            show_help
            exit 1
            ;;
    esac
    
    log "${GREEN}✅ Test execution completed!${NC}"
}

# Run main function with all arguments
main "$@" 
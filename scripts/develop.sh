#!/usr/bin/env bash

# SIG Saint-Louis Development and Deployment Script
# Usage: ./scripts/develop.sh [command]

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Functions
print_header() {
    echo -e "${GREEN}=== $1 ===${NC}"
}

print_error() {
    echo -e "${RED}Error: $1${NC}"
    exit 1
}

print_warning() {
    echo -e "${YELLOW}Warning: $1${NC}"
}

# Check Python version
check_python() {
    if ! command -v python3 &> /dev/null; then
        print_error "Python 3 is not installed"
    fi
    
    PYTHON_VERSION=$(python3 --version | awk '{print $2}')
    print_header "Python $PYTHON_VERSION"
}

# Setup virtual environment
setup_venv() {
    print_header "Setting up virtual environment"
    
    if [ ! -d ".venv" ]; then
        python3 -m venv .venv
        echo "Virtual environment created"
    else
        echo "Virtual environment already exists"
    fi
    
    # Activate venv
    source .venv/bin/activate
    echo "Virtual environment activated"
}

# Install dependencies
install_deps() {
    print_header "Installing dependencies"
    
    setup_venv
    pip install --upgrade pip setuptools wheel
    pip install -r requirements.txt
    echo -e "${GREEN}Dependencies installed${NC}"
}

# Install development dependencies
install_dev_deps() {
    print_header "Installing development dependencies"
    
    setup_venv
    pip install -r requirements.txt
    pip install pytest pytest-cov pytest-asyncio
    pip install black flake8 isort mypy
    echo -e "${GREEN}Development dependencies installed${NC}"
}

# Format code
format_code() {
    print_header "Formatting code"
    
    isort app/ tests/
    black app/ tests/
    echo -e "${GREEN}Code formatted${NC}"
}

# Lint code
lint_code() {
    print_header "Linting code"
    
    flake8 app/ tests/ --max-line-length=100 || true
    echo -e "${GREEN}Linting complete${NC}"
}

# Type check
type_check() {
    print_header "Type checking"
    
    mypy app/ || true
    echo -e "${GREEN}Type check complete${NC}"
}

# Run tests
run_tests() {
    print_header "Running tests"
    
    setup_venv
    pytest tests/ -v --cov=app --cov-report=html --cov-report=term
    echo -e "${GREEN}Tests complete${NC}"
}

# Run development server
dev_server() {
    print_header "Starting development server"
    
    setup_venv
    uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
}

# Run production server
prod_server() {
    print_header "Starting production server"
    
    setup_venv
    gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
}

# Clean environment
clean() {
    print_header "Cleaning environment"
    
    find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
    find . -type f -name '*.pyc' -delete
    rm -rf .pytest_cache
    rm -rf .coverage
    rm -rf htmlcov
    echo -e "${GREEN}Environment cleaned${NC}"
}

# Help message
show_help() {
    cat << EOF
SIG Saint-Louis Development Script

Usage: ./scripts/develop.sh [command]

Commands:
    install-deps    Install runtime dependencies
    install-all     Install runtime and dev dependencies
    format          Format code (isort, black)
    lint            Lint code (flake8)
    type-check      Type check code (mypy)
    test            Run tests with coverage
    dev             Run development server (with reload)
    prod            Run production server
    clean           Clean environment (__pycache__, .pyc, etc.)
    help            Show this help message

Example:
    ./scripts/develop.sh install-all
    ./scripts/develop.sh format
    ./scripts/develop.sh test
    ./scripts/develop.sh dev
EOF
}

# Main
check_python

case "${1:-help}" in
    install-deps)
        install_deps
        ;;
    install-all|install)
        install_dev_deps
        ;;
    format)
        setup_venv
        format_code
        ;;
    lint)
        setup_venv
        lint_code
        ;;
    type-check|types)
        setup_venv
        type_check
        ;;
    test|tests)
        run_tests
        ;;
    dev)
        dev_server
        ;;
    prod)
        prod_server
        ;;
    clean)
        clean
        ;;
    help)
        show_help
        ;;
    *)
        print_error "Unknown command: $1"
        show_help
        ;;
esac

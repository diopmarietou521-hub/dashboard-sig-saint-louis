# Development Makefile for SIG Saint-Louis
# Provides convenient shortcuts for common development tasks

.PHONY: help install install-dev format lint type-test test dev prod clean

# Variables
VENV_DIR := .venv
PYTHON := python3
PIP := $(VENV_DIR)/bin/pip
PYTHON_BIN := $(VENV_DIR)/bin/python

help:
	@echo "SIG Saint-Louis - Development Makefile"
	@echo ""
	@echo "Available commands:"
	@echo "  make install       - Install runtime dependencies"
	@echo "  make install-dev   - Install all development dependencies"
	@echo "  make format        - Format code (black, isort)"
	@echo "  make lint          - Lint code (flake8)"
	@echo "  make type          - Type checking (mypy)"
	@echo "  make test          - Run tests with coverage"
	@echo "  make dev           - Run development server"
	@echo "  make prod          - Run production server"
	@echo "  make clean         - Clean environment"
	@echo ""

install: | $(VENV_DIR)
	@echo "Installing runtime dependencies..."
	@$(PIP) install --upgrade pip setuptools wheel
	@$(PIP) install -r requirements.txt
	@echo "✓ Dependencies installed"

install-dev: install
	@echo "Installing development dependencies..."
	@$(PIP) install pytest pytest-cov pytest-asyncio
	@$(PIP) install black flake8 isort mypy
	@echo "✓ Development dependencies installed"

$(VENV_DIR):
	@echo "Creating virtual environment..."
	@$(PYTHON) -m venv $(VENV_DIR)
	@echo "✓ Virtual environment created"

format: | $(VENV_DIR)
	@echo "Formatting code..."
	@$(VENV_DIR)/bin/isort app/ tests/
	@$(VENV_DIR)/bin/black app/ tests/
	@echo "✓ Code formatted"

lint: | $(VENV_DIR)
	@echo "Linting code..."
	@$(VENV_DIR)/bin/flake8 app/ tests/ --max-line-length=100 || true
	@echo "✓ Linting complete"

type: | $(VENV_DIR)
	@echo "Type checking..."
	@$(VENV_DIR)/bin/mypy app/ || true
	@echo "✓ Type check complete"

test: | $(VENV_DIR)
	@echo "Running tests..."
	@$(VENV_DIR)/bin/pytest tests/ -v --cov=app --cov-report=html --cov-report=term
	@echo "✓ Tests complete"

dev: | $(VENV_DIR)
	@echo "Starting development server..."
	@$(VENV_DIR)/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

prod: install
	@echo "Starting production server..."
	@$(PIP) install gunicorn
	@$(VENV_DIR)/bin/gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000

clean:
	@echo "Cleaning environment..."
	@find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	@find . -type f -name '*.pyc' -delete
	@rm -rf .pytest_cache .coverage htmlcov
	@echo "✓ Environment cleaned"

.DEFAULT_GOAL := help

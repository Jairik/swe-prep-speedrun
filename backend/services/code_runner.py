"""Safe subprocess execution for Python and C++ user code."""

import subprocess
import tempfile
import textwrap
from pathlib import Path
from typing import Any


PYTHON_TIMEOUT = 15
CPP_TIMEOUT = 20


def run_python(code: str, tests: str) -> dict[str, Any]:
    """Execute Python code with bundled unit tests in a temp directory."""
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        solution = tmp_path / "solution.py"
        test_file = tmp_path / "test_solution.py"

        solution.write_text(code)
        test_file.write_text(tests)

        # Wrap tests to import from solution module
        runner = tmp_path / "run_tests.py"
        runner.write_text(
            textwrap.dedent(
                """\
                import unittest
                import sys
                sys.path.insert(0, '.')
                loader = unittest.TestLoader()
                suite = loader.discover('.', pattern='test_*.py')
                runner = unittest.TextTestRunner(verbosity=2)
                result = runner.run(suite)
                sys.exit(0 if result.wasSuccessful() else 1)
                """
            )
        )

        try:
            proc = subprocess.run(
                ["python", str(runner)],
                cwd=tmp,
                capture_output=True,
                text=True,
                timeout=PYTHON_TIMEOUT,
            )
            passed = proc.returncode == 0
            # Parse test count from output
            total = proc.stdout.count("test_") + proc.stderr.count("test_")
            return {
                "passed": passed,
                "total": max(total, 1),
                "failures": [] if passed else [proc.stdout + proc.stderr],
                "stdout": proc.stdout,
                "stderr": proc.stderr,
            }
        except subprocess.TimeoutExpired:
            return {
                "passed": False,
                "total": 0,
                "failures": ["Execution timed out"],
                "stdout": "",
                "stderr": "Timeout",
            }
        except FileNotFoundError:
            return {
                "passed": False,
                "total": 0,
                "failures": ["Python not found on PATH"],
                "stdout": "",
                "stderr": "python not found",
            }


def run_cpp(code: str, tests: str) -> dict[str, Any]:
    """Compile and run C++ code with a simple assert-based test harness."""
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        solution = tmp_path / "solution.cpp"
        test_file = tmp_path / "test_runner.cpp"
        binary = tmp_path / "test_runner"

        # Combine user code and test harness
        full_source = (
            "#include <iostream>\n"
            "#include <vector>\n"
            "#include <string>\n"
            "#include <algorithm>\n"
            "#include <cassert>\n"
            "#include <queue>\n"
            "#include <unordered_map>\n"
            "#include <climits>\n\n"
            + code
            + "\n\n"
            + tests
            + "\n\nint main() { run_tests(); std::cout << \"All tests passed\\n\"; return 0; }\n"
        )
        test_file.write_text(full_source)

        try:
            compile_proc = subprocess.run(
                ["g++", "-std=c++17", "-O2", "-o", str(binary), str(test_file)],
                capture_output=True,
                text=True,
                timeout=CPP_TIMEOUT,
            )
            if compile_proc.returncode != 0:
                return {
                    "passed": False,
                    "total": 1,
                    "failures": [compile_proc.stderr],
                    "stdout": compile_proc.stdout,
                    "stderr": compile_proc.stderr,
                }

            run_proc = subprocess.run(
                [str(binary)],
                capture_output=True,
                text=True,
                timeout=CPP_TIMEOUT,
            )
            passed = run_proc.returncode == 0
            return {
                "passed": passed,
                "total": 1,
                "failures": [] if passed else [run_proc.stderr or run_proc.stdout],
                "stdout": run_proc.stdout,
                "stderr": run_proc.stderr,
            }
        except subprocess.TimeoutExpired:
            return {
                "passed": False,
                "total": 0,
                "failures": ["Execution timed out"],
                "stdout": "",
                "stderr": "Timeout",
            }
        except FileNotFoundError:
            return {
                "passed": False,
                "total": 0,
                "failures": ["g++ not found on PATH"],
                "stdout": "",
                "stderr": "g++ not found",
            }


def run_code(language: str, code: str, tests: str) -> dict[str, Any]:
    """Dispatch code execution to the appropriate language runner."""
    if language == "python":
        return run_python(code, tests)
    if language == "cpp":
        return run_cpp(code, tests)
    return {
        "passed": False,
        "total": 0,
        "failures": [f"Unsupported language: {language}"],
        "stdout": "",
        "stderr": "",
    }

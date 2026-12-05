"""Preserve frozen evidence; distinguish a blocked navigation from failed assertions."""
from pathlib import Path
from tempfile import mkdtemp


def run_directory(root, name):
    base = Path(root) / name
    base.mkdir(parents=True, exist_ok=True)
    return Path(mkdtemp(prefix='run-', dir=base))


def navigation_error_state(exc, navigation_error_type):
    if isinstance(exc, navigation_error_type) and 'net::ERR_BLOCKED_BY_ADMINISTRATOR' in str(exc):
        return 'BLOCKED'
    return 'FAIL'


def navigation_check(navigate, verify, navigation_error_type):
    try:
        response = navigate()
    except Exception as exc:
        return navigation_error_state(exc, navigation_error_type), str(exc)
    try:
        verify(response)
    except Exception as exc:
        return 'FAIL', str(exc)
    return 'PASS', ''

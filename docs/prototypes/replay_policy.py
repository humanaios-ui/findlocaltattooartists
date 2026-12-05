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


def write_browser_receipt(out, filename, data, results, not_tested, aborted=False):
    import hashlib
    import json
    summary = {'sha256': hashlib.sha256(data).hexdigest(), 'results': results,
               'pass': sum(s == 'PASS' for _, s in results),
               'fail': sum(s == 'FAIL' for _, s in results),
               'blocked': sum(s == 'BLOCKED' for _, s in results),
               'not_tested': not_tested, 'aborted': aborted}
    (Path(out) / filename).write_text(json.dumps(summary, indent=2) + '\n')
    print(json.dumps(summary), flush=True)
    return summary


def abort_secure_navigation(out, data, results, exc, navigation_error_type, not_tested):
    if navigation_error_state(exc, navigation_error_type) == 'BLOCKED':
        return False
    results.append(('actual native secure browser WebCrypto navigation', 'FAIL'))
    print('FAIL secure navigation:', str(exc)[:300], flush=True)
    write_browser_receipt(out, 'browser-results-d1-1.json', data, results,
                          [*not_tested, 'remaining browser assertions (aborted)'], aborted=True)
    raise SystemExit(1)

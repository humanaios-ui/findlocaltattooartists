import pathlib
import tempfile
import unittest
from replay_policy import navigation_check, navigation_error_state, run_directory

class NavigationError(Exception):
    pass

def fail(exc):
    raise exc

class ReviewRegressions(unittest.TestCase):
    def test_admin_navigation_block_only(self):
        self.assertEqual(navigation_check(lambda: fail(NavigationError('net::ERR_BLOCKED_BY_ADMINISTRATOR')), lambda _: None, NavigationError)[0], 'BLOCKED')
    def test_assertion_in_navigation_is_failure(self):
        self.assertEqual(navigation_check(lambda: fail(AssertionError('net::ERR_BLOCKED_BY_ADMINISTRATOR')), lambda _: None, NavigationError)[0], 'FAIL')
    def test_missing_header_is_failure(self):
        self.assertEqual(navigation_check(lambda: {}, lambda headers: headers['csp'], NavigationError)[0], 'FAIL')
    def test_header_or_page_assertion_is_failure(self):
        for exc in [AssertionError('bad header'), AssertionError('missing heading'), NavigationError('net::ERR_BLOCKED_BY_ADMINISTRATOR')]:
            self.assertEqual(navigation_check(lambda: {}, lambda _: fail(exc), NavigationError)[0], 'FAIL')
    def test_other_navigation_error_is_failure(self):
        self.assertEqual(navigation_error_state(NavigationError('net::ERR_CONNECTION_REFUSED'), NavigationError), 'FAIL')
    def test_success(self):
        self.assertEqual(navigation_check(lambda: 200, lambda _: None, NavigationError)[0], 'PASS')
    def test_replays_never_overwrite_frozen_receipt(self):
        with tempfile.TemporaryDirectory() as directory:
            root=pathlib.Path(directory); frozen=root/'browser-results.json';frozen.write_text('historical')
            a=run_directory(root,'replay-output');b=run_directory(root,'replay-output');self.assertNotEqual(a,b)
            (a/'browser-results.json').write_text('first');(b/'browser-results.json').write_text('second')
            self.assertEqual(frozen.read_text(),'historical');self.assertEqual((a/'browser-results.json').read_text(),'first')

if __name__=='__main__':
    unittest.main()

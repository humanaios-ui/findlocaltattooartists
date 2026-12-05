import json
import pathlib
import tempfile
import unittest
from replay_policy import navigation_check, navigation_error_state, run_directory, abort_secure_navigation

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

class NavigationReceiptTests(unittest.TestCase):
    def test_failed_navigation_writes_fail_receipt_before_exit(self):
        for exc in [NavigationError('net::ERR_CONNECTION_REFUSED'), NavigationError('Timeout 3000ms exceeded'), AssertionError('net::ERR_BLOCKED_BY_ADMINISTRATOR')]:
            with self.subTest(exc=exc), tempfile.TemporaryDirectory() as directory:
                results=[]
                with self.assertRaises(SystemExit) as raised:
                    abort_secure_navigation(directory, b'fixture', results, exc, NavigationError, ['hosted auth'])
                self.assertEqual(raised.exception.code, 1)
                receipt=json.loads((pathlib.Path(directory)/'browser-results-d1-1.json').read_text())
                self.assertEqual((receipt['fail'],receipt['blocked'],receipt['aborted']), (1,0,True))
                self.assertIn('remaining browser assertions (aborted)',receipt['not_tested'])
    def test_admin_navigation_block_may_fall_back_without_abort(self):
        with tempfile.TemporaryDirectory() as directory:
            results=[]
            self.assertFalse(abort_secure_navigation(directory,b'fixture',results,NavigationError('net::ERR_BLOCKED_BY_ADMINISTRATOR'),NavigationError,[]))
            self.assertEqual(results,[])
            self.assertFalse((pathlib.Path(directory)/'browser-results-d1-1.json').exists())

if __name__=='__main__':
    unittest.main()

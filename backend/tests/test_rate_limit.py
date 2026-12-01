import concurrent.futures
import unittest

from app.rate_limit import (
    RateLimitExceeded,
    RateLimiterCapacityExceeded,
    UserGenerationRateLimiter,
)


class UserGenerationRateLimiterTests(unittest.TestCase):
    def test_enforces_minute_and_day_windows(self):
        now = [120.0]
        limiter = UserGenerationRateLimiter(
            per_minute=2,
            per_day=2,
            clock=lambda: now[0],
        )

        limiter.consume("user-a")
        limiter.consume("user-a")
        with self.assertRaises(RateLimitExceeded) as error:
            limiter.consume("user-a")
        self.assertEqual(error.exception.period, "minute")
        self.assertEqual(error.exception.retry_after, 60)

        now[0] = 180.0
        with self.assertRaises(RateLimitExceeded) as error:
            limiter.consume("user-a")
        self.assertEqual(error.exception.period, "day")

    def test_requests_from_one_user_are_atomic(self):
        limiter = UserGenerationRateLimiter(
            per_minute=3,
            per_day=20,
            clock=lambda: 120.0,
        )

        def consume():
            try:
                limiter.consume("same-user")
                return True
            except RateLimitExceeded:
                return False

        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            results = list(pool.map(lambda _: consume(), range(24)))

        self.assertEqual(sum(results), 3)

    def test_expired_users_are_removed_and_capacity_is_bounded(self):
        now = [0.0]
        limiter = UserGenerationRateLimiter(
            per_minute=2,
            per_day=5,
            max_users=1,
            clock=lambda: now[0],
        )

        limiter.consume("first")
        with self.assertRaises(RateLimiterCapacityExceeded):
            limiter.consume("second")

        now[0] = 86401.0
        limiter.consume("second")


if __name__ == "__main__":
    unittest.main()

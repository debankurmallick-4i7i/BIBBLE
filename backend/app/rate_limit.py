from dataclasses import dataclass
import math
import threading
import time
from typing import Callable


@dataclass
class _UserWindow:
    minute: int
    minute_count: int
    day: int
    day_count: int
    last_seen: float


class RateLimitExceeded(Exception):
    def __init__(self, retry_after: int, period: str):
        self.retry_after = retry_after
        self.period = period
        super().__init__(period)


class RateLimiterCapacityExceeded(Exception):
    pass


class UserGenerationRateLimiter:
    """Thread-safe fixed-window limiter with bounded in-process state."""

    def __init__(
        self,
        per_minute: int,
        per_day: int,
        max_users: int = 5000,
        clock: Callable[[], float] = time.time,
    ):
        if per_minute < 1 or per_day < 1:
            raise ValueError("Rate limits must be positive integers.")
        if per_minute > 1000 or per_day > 10000:
            raise ValueError("Configured rate limits exceed the safe maximum.")
        if max_users < 1:
            raise ValueError("max_users must be positive.")

        self.per_minute = per_minute
        self.per_day = per_day
        self.max_users = max_users
        self._clock = clock
        self._users: dict[str, _UserWindow] = {}
        self._lock = threading.Lock()

    def consume(self, user_id: str) -> None:
        now = self._clock()
        minute = int(now // 60)
        day = int(now // 86400)

        with self._lock:
            expired_users = [
                key for key, window in self._users.items()
                if now - window.last_seen >= 86400
            ]
            for key in expired_users:
                del self._users[key]

            window = self._users.get(user_id)
            if window is None:
                if len(self._users) >= self.max_users:
                    raise RateLimiterCapacityExceeded()
                window = _UserWindow(
                    minute=minute,
                    minute_count=0,
                    day=day,
                    day_count=0,
                    last_seen=now,
                )
                self._users[user_id] = window

            window.last_seen = now

            if window.day != day:
                window.day = day
                window.day_count = 0
            if window.minute != minute:
                window.minute = minute
                window.minute_count = 0

            if window.minute_count >= self.per_minute:
                retry_after = math.ceil((minute + 1) * 60 - now)
                raise RateLimitExceeded(max(1, retry_after), "minute")
            if window.day_count >= self.per_day:
                retry_after = math.ceil((day + 1) * 86400 - now)
                raise RateLimitExceeded(max(1, retry_after), "day")

            window.minute_count += 1
            window.day_count += 1

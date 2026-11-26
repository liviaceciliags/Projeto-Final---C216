import hashlib
import secrets
from collections import defaultdict, deque
from threading import Lock
from time import monotonic

from pwdlib import PasswordHash

password_hasher = PasswordHash.recommended()
DUMMY_HASH = password_hasher.hash("not-a-real-account-password")
COOKIE_NAME = "feira_session"


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def new_token() -> str:
    return secrets.token_urlsafe(32)


class AuthLimiter:
    """Single-process protection; use a shared proxy limiter for multiple workers."""

    def __init__(self) -> None:
        self.attempts: dict[str, deque[float]] = defaultdict(deque)
        self.lock = Lock()

    def allow(self, key: str) -> bool:
        now = monotonic()
        with self.lock:
            for old_key in list(self.attempts):
                if not self.attempts[old_key] or self.attempts[old_key][-1] <= now - 60:
                    del self.attempts[old_key]
            if key not in self.attempts and len(self.attempts) >= 10000:
                return False
            history = self.attempts[key]
            while history and history[0] <= now - 60:
                history.popleft()
            if len(history) >= 30:
                return False
            history.append(now)
            return True

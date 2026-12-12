"""In-process Server-Sent Events (SSE) broadcaster for live dashboard updates."""

from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from threading import Lock
from typing import Any


class EventBroadcaster:
    """Thread-safe pub/sub broadcaster bridging sync routes and async SSE streams."""

    def __init__(self) -> None:
        self._lock = Lock()
        self._subscribers: list[tuple[asyncio.AbstractEventLoop, asyncio.Queue[dict[str, Any]]]] = []

    def subscribe(self) -> tuple[asyncio.AbstractEventLoop, asyncio.Queue[dict[str, Any]]]:
        loop = asyncio.get_running_loop()
        queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=100)
        with self._lock:
            self._subscribers.append((loop, queue))
        return loop, queue

    def unsubscribe(
        self, subscriber: tuple[asyncio.AbstractEventLoop, asyncio.Queue[dict[str, Any]]]
    ) -> None:
        with self._lock:
            if subscriber in self._subscribers:
                self._subscribers.remove(subscriber)

    def publish(self, event_type: str, payload: Any) -> None:
        message = {
            "type": event_type,
            "payload": payload,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        with self._lock:
            subscribers = list(self._subscribers)

        for loop, queue in subscribers:
            if loop.is_closed():
                continue

            def _enqueue(q: asyncio.Queue[dict[str, Any]] = queue, msg: dict[str, Any] = message) -> None:
                if q.full():
                    try:
                        q.get_nowait()
                    except asyncio.QueueEmpty:
                        pass
                q.put_nowait(msg)

            loop.call_soon_threadsafe(_enqueue)

    @staticmethod
    def format_sse(event_type: str, data: Any) -> str:
        serialized = json.dumps(data, default=str)
        return f"event: {event_type}\ndata: {serialized}\n\n"


broadcaster = EventBroadcaster()

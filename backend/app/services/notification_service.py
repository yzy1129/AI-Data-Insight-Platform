import json
import asyncio
from typing import Dict, Set, Optional
from fastapi import WebSocket
from datetime import datetime


class ConnectionManager:
    def __init__(self):
        self._connections: Dict[int, Set[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        async with self._lock:
            if user_id not in self._connections:
                self._connections[user_id] = set()
            self._connections[user_id].add(websocket)

    async def disconnect(self, user_id: int, websocket: WebSocket):
        async with self._lock:
            if user_id in self._connections:
                self._connections[user_id].discard(websocket)
                if not self._connections[user_id]:
                    del self._connections[user_id]

    async def send_to_user(self, user_id: int, message: dict):
        async with self._lock:
            connections = self._connections.get(user_id, set()).copy()
        dead = []
        for ws in connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        if dead:
            async with self._lock:
                for ws in dead:
                    if user_id in self._connections:
                        self._connections[user_id].discard(ws)

    async def broadcast(self, message: dict):
        async with self._lock:
            all_connections = []
            for uid, conns in self._connections.items():
                for ws in conns:
                    all_connections.append((uid, ws))
        dead = []
        for uid, ws in all_connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append((uid, ws))
        if dead:
            async with self._lock:
                for uid, ws in dead:
                    if uid in self._connections:
                        self._connections[uid].discard(ws)

    def get_online_count(self) -> int:
        return len(self._connections)

    def is_user_online(self, user_id: int) -> bool:
        return user_id in self._connections and len(self._connections[user_id]) > 0


manager = ConnectionManager()

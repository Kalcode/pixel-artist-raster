"""One live studio tab per loopback server. Commands expire without a client."""
import secrets
import threading
import time


class Bridge:
    def __init__(self):
        self.cv = threading.Condition()
        self.client = None
        self.last = 0
        self.active = None
        self.response = None
        self.delivered = False

    def connected(self):
        return self.client is not None and time.monotonic() - self.last < 8

    def poll(self, payload, wait=3):
        client = payload.get("client")
        if not isinstance(client, str) or not 8 <= len(client) <= 80:
            raise ValueError("Missing tab identifier")
        with self.cv:
            if payload.get("release"):
                if self.client == client:
                    self.client = None
                    self.cv.notify_all()
                return {}
            if self.client != client and self.connected() and not payload.get("claim"):
                return {"standby": True}
            if self.client != client and self.active and self.delivered:
                return {"standby": True}
            self.client = client
            self.last = time.monotonic()
            self.cv.notify_all()
            self.cv.wait_for(
                lambda: self.client != client or self.active and not self.delivered,
                wait,
            )
            if self.client != client:
                return {"standby": True}
            self.last = time.monotonic()
            if self.active and not self.delivered:
                self.delivered = True
                return self.active
            return {}

    def acknowledge(self, payload):
        with self.cv:
            if (
                self.active
                and self.delivered
                and self.client == payload.get("client")
                and self.active["id"] == payload.get("id")
            ):
                self.response = payload.get("response") or {
                    "error": "Missing browser response."
                }
                self.cv.notify_all()
                return {"accepted": True}
            return {"accepted": False}

    def call(self, command, timeout=15):
        with self.cv:
            if self.active:
                return {
                    "error": "Another studio action is in progress. Retry after it finishes."
                }
            self.response = None
            self.active = {"id": secrets.token_hex(12), "command": command}
            self.delivered = False
            self.cv.notify_all()
            try:
                if self.cv.wait_for(lambda: self.response is not None, timeout):
                    return self.response
                reason = (
                    "Studio did not confirm delivery. Inspect before retrying."
                    if self.delivered
                    else "No connected editor. Open the local studio and enable the MCP link."
                )
                return {"error": reason}
            finally:
                self.active = None
                self.delivered = False
                self.cv.notify_all()

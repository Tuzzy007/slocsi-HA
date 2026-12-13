"""Az ESP32 helyi HTTP API-jának kliense (lásd klocsi.ino: startLocalServer)."""

from __future__ import annotations

import asyncio
from typing import Any

import aiohttp
from yarl import URL

from .const import REQUEST_TIMEOUT


class LocsiError(Exception):
    """Az eszköz nem érhető el vagy értelmezhetetlen választ adott."""


class LocsiAuthError(LocsiError):
    """Hibás eszköz-PIN."""


class LocsiLockedError(LocsiError):
    """Az eszköz a sok hibás PIN miatt ideiglenesen zárolt."""


class LocsiOutdatedError(LocsiError):
    """A firmware túl régi (nem küld esp_id-t)."""


class LocsiClient:
    """Egy Locsi vezérlő."""

    def __init__(
        self, session: aiohttp.ClientSession, host: str, port: int, pin: str
    ) -> None:
        self._session = session
        self._base = URL.build(scheme="http", host=host, port=port)
        self._pin = pin
        # Az ESP webszervere egyszerre egy klienst szolgál ki.
        self._lock = asyncio.Lock()

    async def _request(
        self, method: str, path: str, payload: dict[str, Any] | None = None
    ) -> Any:
        async with self._lock:
            try:
                async with self._session.request(
                    method,
                    self._base.with_path(path),
                    json=payload,
                    headers={"X-Pin": self._pin},
                    timeout=aiohttp.ClientTimeout(total=REQUEST_TIMEOUT),
                    allow_redirects=False,
                ) as response:
                    if response.status == 401:
                        raise LocsiAuthError("Hibás PIN")
                    if response.status == 429:
                        raise LocsiLockedError("Az eszköz ideiglenesen zárolt")
                    if response.status != 200:
                        raise LocsiError(f"HTTP {response.status}")
                    return await response.json(content_type=None)
            except (aiohttp.ClientError, TimeoutError, ValueError) as err:
                raise LocsiError(str(err) or type(err).__name__) from err

    async def async_get_state(self) -> dict[str, Any]:
        state = await self._request("GET", "/api/state")
        if not isinstance(state, dict) or "zones" not in state:
            raise LocsiError("Váratlan válasz")
        if not state.get("esp_id") or "owned" not in state:
            raise LocsiOutdatedError("Firmware 3.6.0 vagy újabb szükséges")
        return state

    async def async_get_schedules(self) -> list[dict[str, Any]]:
        data = await self._request("GET", "/api/sched")
        if not isinstance(data, list):
            raise LocsiError("Váratlan válasz")
        return data

    async def async_start_zone(self, zone: int, minutes: int) -> None:
        await self._request(
            "POST", "/api/zone", {"zone": zone, "action": "toggle", "duration": minutes}
        )

    async def async_stop_zone(self, zone: int) -> None:
        await self._request("POST", "/api/zone", {"zone": zone, "action": "stop"})

    async def async_stop_all(self) -> None:
        await self._request("POST", "/api/stopall")


async def async_get_cloud(
    session: aiohttp.ClientSession, url: str, token: str
) -> dict[str, Any]:
    """Naptár és okos terv a Locsi szerverről (csak olvasó token)."""
    try:
        async with session.get(
            URL(url).update_query(action="ha_calendar"),
            headers={"Authorization": f"Bearer {token}"},
            timeout=aiohttp.ClientTimeout(total=REQUEST_TIMEOUT),
            allow_redirects=False,
        ) as response:
            if response.status == 401:
                raise LocsiAuthError("Érvénytelen token")
            if response.status != 200:
                raise LocsiError(f"HTTP {response.status}")
            data = await response.json(content_type=None)
    except (aiohttp.ClientError, TimeoutError, ValueError) as err:
        raise LocsiError(str(err) or type(err).__name__) from err
    if not isinstance(data, dict) or not isinstance(data.get("days"), dict):
        raise LocsiError("Váratlan válasz (frissítve van a szerver?)")
    return data

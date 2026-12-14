"""Állapot-lekérdezés."""

from __future__ import annotations

import logging
import time
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import LocsiAuthError, LocsiClient, LocsiError, async_get_cloud
from .const import (
    CLOUD_INTERVAL,
    CONF_CLOUD_TOKEN,
    CONF_CLOUD_URL,
    DEFAULT_DURATION,
    DOMAIN,
    SCAN_INTERVAL,
    SCHEDULE_INTERVAL,
)

_LOGGER = logging.getLogger(__name__)

type LocsiConfigEntry = ConfigEntry[LocsiCoordinator]


class LocsiCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Egy vezérlő állapota."""

    config_entry: LocsiConfigEntry

    def __init__(
        self, hass: HomeAssistant, entry: LocsiConfigEntry, client: LocsiClient
    ) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=SCAN_INTERVAL,
        )
        self.client = client
        self.duration = DEFAULT_DURATION  # kézi indítás időtartama (perc)
        self.schedules: list[dict[str, Any]] = []
        self.cloud: dict[str, Any] | None = None
        self.cloud_error: str | None = None
        self._schedules_at = 0.0
        self._cloud_at = 0.0

    async def _async_refresh_extras(self) -> None:
        """Ütemezés és felhős adatok: hibájuk nem teszi elérhetetlenné az eszközt."""
        now = time.monotonic()
        if not self._schedules_at or now - self._schedules_at >= SCHEDULE_INTERVAL:
            try:
                self.schedules = await self.client.async_get_schedules()
                self._schedules_at = now
            except LocsiError as err:
                _LOGGER.debug("Ütemezés lekérése sikertelen: %s", err)
        token = self.config_entry.options.get(CONF_CLOUD_TOKEN)
        if token and (not self._cloud_at or now - self._cloud_at >= CLOUD_INTERVAL):
            self._cloud_at = now
            try:
                self.cloud = await async_get_cloud(
                    async_get_clientsession(self.hass),
                    self.config_entry.options[CONF_CLOUD_URL],
                    token,
                )
                self.cloud_error = None
            except LocsiError as err:
                self.cloud_error = str(err)
                # Elavult tervet nem mutatunk; helyi ütemezésre esünk vissza.
                self.cloud = None
                _LOGGER.warning("A Locsi felhő nem érhető el: %s", err)

    async def _async_update_data(self) -> dict[str, Any]:
        try:
            state = await self.client.async_get_state()
        except LocsiAuthError as err:
            # Nem próbálkozunk tovább rossz PIN-nel, különben az eszköz zárol.
            raise ConfigEntryAuthFailed(str(err)) from err
        except LocsiError as err:
            raise UpdateFailed(str(err)) from err
        if state["esp_id"] != self.config_entry.unique_id:
            raise UpdateFailed("Ezen a címen most egy másik eszköz válaszol")
        await self._async_refresh_extras()
        return state

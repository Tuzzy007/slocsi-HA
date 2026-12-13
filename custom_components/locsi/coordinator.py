"""Állapot-lekérdezés."""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import LocsiAuthError, LocsiClient, LocsiError
from .const import DEFAULT_DURATION, DOMAIN, SCAN_INTERVAL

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
        return state

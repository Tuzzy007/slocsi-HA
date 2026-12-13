"""Összes zóna leállítása."""

from __future__ import annotations

from homeassistant.components.button import ButtonEntity
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .api import LocsiError
from .coordinator import LocsiConfigEntry
from .entity import LocsiEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LocsiConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    async_add_entities([LocsiStopAllButton(entry.runtime_data, "stop_all")])


class LocsiStopAllButton(LocsiEntity, ButtonEntity):
    _attr_translation_key = "stop_all"

    async def async_press(self) -> None:
        try:
            await self.coordinator.client.async_stop_all()
        except LocsiError as err:
            raise HomeAssistantError(f"Nem sikerült leállítani: {err}") from err
        await self.coordinator.async_request_refresh()

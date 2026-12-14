"""Zónák: a vezérlőhöz rendelt minden zónához egy kapcsoló."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchDeviceClass, SwitchEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .api import LocsiError
from .coordinator import LocsiConfigEntry, LocsiCoordinator
from .entity import LocsiEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LocsiConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    coordinator = entry.runtime_data
    added: set[int] = set()

    @callback
    def _add_new_zones() -> None:
        # A zóna-kiosztás a Locsi appban változhat, és induláskor késve is megérkezhet.
        new = [
            zone
            for zone, owned in enumerate(coordinator.data["owned"])
            if owned and zone not in added
        ]
        added.update(new)
        if new:
            async_add_entities(LocsiZoneSwitch(coordinator, zone) for zone in new)

    _add_new_zones()
    entry.async_on_unload(coordinator.async_add_listener(_add_new_zones))


class LocsiZoneSwitch(LocsiEntity, SwitchEntity):
    _attr_device_class = SwitchDeviceClass.SWITCH
    _attr_translation_key = "zone"

    def __init__(self, coordinator: LocsiCoordinator, zone: int) -> None:
        super().__init__(coordinator, f"zone_{zone + 1}")
        self._zone = zone
        self._attr_translation_placeholders = {"zone": str(zone + 1)}
        self._attr_extra_state_attributes = {"zone": zone + 1}

    @property
    def name(self) -> str | None:
        return self.coordinator.zone_name(self._zone) or super().name

    @property
    def available(self) -> bool:
        return super().available and bool(self.coordinator.data["owned"][self._zone])

    @property
    def is_on(self) -> bool:
        return bool(self.coordinator.data["zones"][self._zone])

    async def async_turn_on(self, **kwargs: Any) -> None:
        try:
            await self.coordinator.client.async_start_zone(
                self._zone, self.coordinator.duration
            )
        except LocsiError as err:
            raise HomeAssistantError(f"Nem sikerült elindítani: {err}") from err
        await self.coordinator.async_request_refresh()

    async def async_turn_off(self, **kwargs: Any) -> None:
        try:
            await self.coordinator.client.async_stop_zone(self._zone)
        except LocsiError as err:
            raise HomeAssistantError(f"Nem sikerült leállítani: {err}") from err
        await self.coordinator.async_request_refresh()

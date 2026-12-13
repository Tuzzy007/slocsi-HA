"""Közös alap-entitás."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN
from .coordinator import LocsiCoordinator


class LocsiEntity(CoordinatorEntity[LocsiCoordinator]):
    _attr_has_entity_name = True

    def __init__(self, coordinator: LocsiCoordinator, key: str) -> None:
        super().__init__(coordinator)
        esp_id = coordinator.config_entry.unique_id
        self._attr_unique_id = f"{esp_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, esp_id)},
            name=coordinator.config_entry.title,
            manufacturer="Locsi",
            model="ESP32 öntözővezérlő",
            sw_version=coordinator.data.get("fw"),
        )

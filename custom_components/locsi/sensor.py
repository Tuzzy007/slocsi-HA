"""Hőmérséklet, páratartalom, eső."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import PERCENTAGE, UnitOfPrecipitationDepth, UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import CONF_CLOUD_TOKEN
from .coordinator import LocsiConfigEntry, LocsiCoordinator
from .entity import LocsiEntity
from .events import next_watering

SENSORS = (
    SensorEntityDescription(
        key="temp",
        device_class=SensorDeviceClass.TEMPERATURE,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        state_class=SensorStateClass.MEASUREMENT,
    ),
    SensorEntityDescription(
        key="hum",
        device_class=SensorDeviceClass.HUMIDITY,
        native_unit_of_measurement=PERCENTAGE,
        state_class=SensorStateClass.MEASUREMENT,
    ),
    SensorEntityDescription(
        key="rain_mm",
        translation_key="rain",
        device_class=SensorDeviceClass.PRECIPITATION,
        native_unit_of_measurement=UnitOfPrecipitationDepth.MILLIMETERS,
        state_class=SensorStateClass.TOTAL_INCREASING,
        suggested_display_precision=1,
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LocsiConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    coordinator = entry.runtime_data
    async_add_entities(LocsiSensor(coordinator, d) for d in SENSORS)
    async_add_entities([LocsiNextWatering(coordinator, "next_watering")])
    if entry.options.get(CONF_CLOUD_TOKEN):
        async_add_entities([LocsiSmartPlan(coordinator, "smart_multiplier")])


class LocsiSensor(LocsiEntity, SensorEntity):
    def __init__(
        self, coordinator: LocsiCoordinator, description: SensorEntityDescription
    ) -> None:
        super().__init__(coordinator, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> float | None:
        # Szenzor nélküli eszköz nem küld temp/hum mezőt.
        return self.coordinator.data.get(self.entity_description.key)


class LocsiNextWatering(LocsiEntity, SensorEntity):
    _attr_translation_key = "next_watering"
    _attr_device_class = SensorDeviceClass.TIMESTAMP

    @property
    def native_value(self) -> datetime | None:
        event = next_watering(self.coordinator)
        return event.start if event else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        event = next_watering(self.coordinator)
        return {"summary": event.summary} if event else {}


class LocsiSmartPlan(LocsiEntity, SensorEntity):
    """A mai okos öntözési terv szorzója."""

    _attr_translation_key = "smart_multiplier"

    @property
    def native_value(self) -> float | None:
        plan = (self.coordinator.cloud or {}).get("plan")
        return plan.get("multiplier") if plan else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        plan = (self.coordinator.cloud or {}).get("plan")
        if not plan:
            return {}
        return {"zones": plan.get("zones"), "source": plan.get("source")}

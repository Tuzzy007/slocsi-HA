"""A kézi indítás időtartama (a HA tárolja, induláskor küldi az eszköznek)."""

from __future__ import annotations

from homeassistant.components.number import NumberMode, RestoreNumber
from homeassistant.const import EntityCategory, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import MAX_DURATION
from .coordinator import LocsiConfigEntry
from .entity import LocsiEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LocsiConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    async_add_entities([LocsiDuration(entry.runtime_data, "duration")])


class LocsiDuration(LocsiEntity, RestoreNumber):
    _attr_translation_key = "duration"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_native_min_value = 1
    _attr_native_max_value = MAX_DURATION
    _attr_native_step = 1
    _attr_native_unit_of_measurement = UnitOfTime.MINUTES
    _attr_mode = NumberMode.BOX

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_number_data()
        if last and last.native_value is not None:
            self.coordinator.duration = int(last.native_value)

    @property
    def available(self) -> bool:
        return True  # helyi beállítás, az eszköz nélkül is állítható

    @property
    def native_value(self) -> int:
        return self.coordinator.duration

    async def async_set_native_value(self, value: float) -> None:
        self.coordinator.duration = int(value)
        self.async_write_ha_state()

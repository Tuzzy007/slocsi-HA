"""Locsolási naptár."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import CONF_CLOUD_TOKEN
from .coordinator import LocsiConfigEntry
from .entity import LocsiEntity
from .events import build_events


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LocsiConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    async_add_entities([LocsiCalendar(entry.runtime_data, "calendar")])


class LocsiCalendar(LocsiEntity, CalendarEntity):
    _attr_translation_key = "watering"

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """A kártyának: miért hiányozhatnak a felhős adatok."""
        coordinator = self.coordinator
        if not coordinator.config_entry.options.get(CONF_CLOUD_TOKEN):
            status = "off"
        else:
            status = "error" if coordinator.cloud_error else "ok"
        return {
            "cloud": status,
            "cloud_error": coordinator.cloud_error,
            "zone_names": (coordinator.cloud or {}).get("zone_names") or [],
        }

    @property
    def event(self) -> CalendarEvent | None:
        now = dt_util.now()
        events = build_events(self.coordinator, now, now + timedelta(days=14))
        return events[0] if events else None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        return build_events(self.coordinator, start_date, end_date)

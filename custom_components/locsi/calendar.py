"""Locsolási naptár."""

from __future__ import annotations

from datetime import datetime, timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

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
    def event(self) -> CalendarEvent | None:
        now = dt_util.now()
        events = build_events(self.coordinator, now, now + timedelta(days=14))
        return events[0] if events else None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        return build_events(self.coordinator, start_date, end_date)

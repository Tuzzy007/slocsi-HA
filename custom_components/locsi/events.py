"""Naptár-események a helyi ütemezésből és (ha van) a felhő adataiból."""

from __future__ import annotations

from collections.abc import Iterator
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.components.calendar import CalendarEvent
from homeassistant.util import dt as dt_util

from .coordinator import LocsiCoordinator

KINDS = {"guest": "vendég", "event": "esemény", "other": "egyéb"}


def _zone_name(coordinator: LocsiCoordinator, zone: int) -> str:
    names = (coordinator.cloud or {}).get("zone_names") or []
    if 0 <= zone < len(names) and names[zone]:
        return str(names[zone])
    return f"Zóna {zone + 1}"


def _timed(day: date, clock: str, minutes: int, summary: str, description: str = "") -> CalendarEvent:
    hour, minute = (int(part) for part in clock.split(":")[:2])
    start = datetime(
        day.year, day.month, day.day, hour, minute, tzinfo=dt_util.get_default_time_zone()
    )
    return CalendarEvent(
        start=start,
        end=start + timedelta(minutes=max(minutes, 1)),
        summary=summary,
        description=description,
    )


def _all_day(day: date, summary: str, description: str = "") -> CalendarEvent:
    return CalendarEvent(
        start=day, end=day + timedelta(days=1), summary=summary, description=description
    )


def _cloud_day(coordinator: LocsiCoordinator, day: date, data: dict[str, Any]) -> Iterator[CalendarEvent]:
    owned = coordinator.data["owned"]
    for run in data.get("waterings", []):
        zone = int(run.get("zone", -1))
        if not (0 <= zone < len(owned) and owned[zone]):
            continue
        name = _zone_name(coordinator, zone)
        minutes = int(run.get("minutes") or 0)
        length = f" · {minutes} perc" if minutes else ""
        status = run.get("status")
        if status == "skipped":
            summary = f"Kihagyva: {name} ({KINDS.get(run.get('reason'), 'egyéb')})"
        elif status == "done":
            how = "kézi" if run.get("manual") else "okos terv"
            summary = f"Lezajlott: {name}{length} ({how})"
        else:
            summary = f"{name}{length}"
        if run.get("time"):
            yield _timed(day, run["time"], minutes, summary, run.get("note") or "")
        else:
            yield _all_day(day, summary)
    for fert in data.get("fertilize", []):
        summary = "Trágyázás (esedékes)" if fert.get("projected") else "Trágyázás"
        if fert.get("time"):
            yield _timed(day, fert["time"], 15, summary, fert.get("note") or "")
        else:
            yield _all_day(day, summary, fert.get("note") or "")
    for block in data.get("blocks", []):
        yield _all_day(
            day,
            f"Locsolás-kihagyás: {KINDS.get(block.get('kind'), 'egyéb')}",
            block.get("note") or "",
        )


def _local_day(coordinator: LocsiCoordinator, day: date) -> Iterator[CalendarEvent]:
    owned = coordinator.data["owned"]
    for sched in coordinator.schedules:
        days = sched.get("days") or []
        if not sched.get("enabled") or day.weekday() >= len(days) or not days[day.weekday()]:
            continue
        minutes = int(sched.get("duration") or 0)
        clock = f"{int(sched.get('hour', 0))}:{int(sched.get('minute', 0))}"
        for zone, selected in enumerate(sched.get("zones") or []):
            if selected and zone < len(owned) and owned[zone] and minutes > 0:
                yield _timed(
                    day, clock, minutes, f"{_zone_name(coordinator, zone)} · {minutes} perc"
                )


def _outside_window(
    coordinator: LocsiCoordinator, day: date, today: date
) -> Iterator[CalendarEvent]:
    """A felhő napi ablakán kívül: teljes kihagyás-lista és trágyázási napló."""
    cloud = coordinator.cloud or {}
    iso = day.isoformat()
    blocks = [
        b for b in cloud.get("blocks") or []
        if str(b.get("from", "")) <= iso <= str(b.get("to", ""))
    ]
    fertilize = [
        {"time": str(f.get("date", ""))[11:16], "note": f.get("note")}
        for f in cloud.get("fertilize_log") or []
        if str(f.get("date", ""))[:10] == iso
    ]
    waterings: list[dict[str, Any]] = []
    if day >= today:
        owned = coordinator.data["owned"]
        for sched in coordinator.schedules:
            days = sched.get("days") or []
            minutes = int(sched.get("duration") or 0)
            if not sched.get("enabled") or day.weekday() >= len(days) or not days[day.weekday()] or minutes <= 0:
                continue
            clock = f"{int(sched.get('hour', 0)):02d}:{int(sched.get('minute', 0)):02d}"
            for zone, selected in enumerate(sched.get("zones") or []):
                if not selected or zone >= len(owned):
                    continue
                run = {"time": clock, "zone": zone, "minutes": minutes, "status": "planned"}
                for block in blocks:
                    if not block.get("zones") or zone in block["zones"]:
                        run.update(status="skipped", reason=block.get("kind"), note=block.get("note"))
                        break
                waterings.append(run)
    yield from _cloud_day(
        coordinator, day, {"waterings": waterings, "fertilize": fertilize, "blocks": blocks}
    )


def build_events(
    coordinator: LocsiCoordinator, start: datetime, end: datetime
) -> list[CalendarEvent]:
    """Az [start, end) tartományt metsző események, időrendben."""
    tz = dt_util.get_default_time_zone()
    cloud_days = (coordinator.cloud or {}).get("days") or {}
    today = dt_util.now().date()
    day = start.astimezone(tz).date() - timedelta(days=1)
    last = min(end.astimezone(tz).date(), day + timedelta(days=100))
    events: list[CalendarEvent] = []
    while day <= last:
        data = cloud_days.get(day.isoformat())
        if data is not None:
            events.extend(_cloud_day(coordinator, day, data))
        elif coordinator.cloud:
            events.extend(_outside_window(coordinator, day, today))
        elif day >= today:  # a múltról a helyi ütemezés nem tud semmit
            events.extend(_local_day(coordinator, day))
        day += timedelta(days=1)
    events = [
        e for e in events if e.end_datetime_local > start and e.start_datetime_local < end
    ]
    return sorted(events, key=lambda e: (e.start_datetime_local, e.summary))


def next_watering(coordinator: LocsiCoordinator) -> CalendarEvent | None:
    """A következő (még el nem kezdődött, nem kihagyott) locsolás."""
    now = dt_util.now()
    for event in build_events(coordinator, now, now + timedelta(days=14)):
        if (
            isinstance(event.start, datetime)
            and event.start > now
            and not event.summary.startswith(("Kihagyva", "Lezajlott", "Trágyázás"))
        ):
            return event
    return None

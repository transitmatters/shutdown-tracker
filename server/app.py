from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from icalendar import Calendar, Event
import json
import os
from chalice import BadRequestError, Chalice, CORSConfig, ConvertToMiddleware, Response
from datadog_lambda.wrapper import datadog_lambda_wrapper
import requests
from urllib.parse import urlencode
from chalicelib import s3
from chalicelib.cache import get_cache_max_age

EASTERN_TIME = ZoneInfo("US/Eastern")

COMMUTER_RAIL_LINE_NAMES = {
    "CR-Fairmount": "Fairmount Line",
    "CR-Fitchburg": "Fitchburg Line",
    "CR-Franklin": "Franklin Line",
    "CR-Greenbush": "Greenbush Line",
    "CR-Haverhill": "Haverhill Line",
    "CR-Kingston": "Kingston/Plymouth Line",
    "CR-Lowell": "Lowell Line",
    "CR-Middleborough": "Middleborough Line",
    "CR-Needham": "Needham Line",
    "CR-NewBedford": "Fall River/New Bedford Line",
    "CR-Newburyport": "Newburyport/Rockport Line",
    "CR-Providence": "Providence/Stoughton Line",
    "CR-Worcester": "Worcester Line",
}

# Calendar filter that expands to every commuter rail route
COMMUTER_RAIL = "commuter-rail"


def line_name(line):
    return COMMUTER_RAIL_LINE_NAMES.get(line, f"{line.capitalize()} Line")


def line_color(line):
    return "purple" if line in COMMUTER_RAIL_LINE_NAMES else line


app = Chalice(app_name="shutdown-tracker")

localhost = "localhost:3000"
TM_CORS_HOST = os.environ.get("TM_CORS_HOST", localhost)

if TM_CORS_HOST != localhost:
    app.register_middleware(ConvertToMiddleware(datadog_lambda_wrapper))
    cors_config = CORSConfig(allow_origin=f"https://{TM_CORS_HOST}", max_age=3600)
else:
    cors_config = CORSConfig(allow_origin="*", max_age=3600)


@app.route("/api/aggregate/{method}", cors=cors_config)
def proxy(method):
    if method is not None:
        query_params = app.current_request.query_params or {}
        # Repeated params (e.g. a station with two platforms sends to_stop twice) must all be forwarded.
        # urlencode() on Chalice's MultiDict keeps only the last value of each key.
        query_string = urlencode([(key, value) for key in query_params for value in query_params.getlist(key)])
        data_dashboard_response = requests.get(
            f"https://dashboard-api.labs.transitmatters.org/api/aggregate/{method}?{query_string}"
        )

        cache_max_age = get_cache_max_age(query_params)

        response = Response(
            body=json.dumps(data_dashboard_response.json(), indent=4, sort_keys=True, default=str),
            headers={"Content-Type": "application/json", "Cache-Control": f"public, max-age={cache_max_age}"},
        )
        return response
    return None


@app.route("/calendar", cors=cors_config)
def calendar():
    # init the calendar
    cal = Calendar()
    cal.add("prodid", "-//MBTA Shutdown Calendar//transitmatters.org//")
    cal.add("version", "2.0")

    shutdowns_file = s3.download("shutdowns.json", compressed=False)
    shutdowns = json.loads(shutdowns_file)
    lines = set(shutdowns.keys())

    # Check is user has filtered by line
    if app.current_request.query_params is not None and app.current_request.query_params.get("line") is not None:
        user_lines = set(app.current_request.query_params.getlist("line"))
        if COMMUTER_RAIL in user_lines:
            user_lines = (user_lines - {COMMUTER_RAIL}) | (lines & COMMUTER_RAIL_LINE_NAMES.keys())
        if not user_lines <= lines:
            # NOTE: This relies on shutdown.json containing an empty array for a line when a shutdown is not planned
            raise BadRequestError("Unknown line, valid choices are: %s" % (", ".join(sorted(lines | {COMMUTER_RAIL}))))
        lines = lines & user_lines

    for line in lines:
        for shutdown in shutdowns[line]:
            event = Event()
            event_name = f"MBTA {line_name(line)} Shutdown | {shutdown['start_station']} - {shutdown['end_station']}"
            event.add("name", event_name)
            event.add("summary", event_name)

            description_paragraphs = [
                f"The MBTA {line_name(line)} will be shut down between {shutdown['start_station']} and {shutdown['end_station']}."
            ]

            reason = shutdown.get("reason")
            if reason:
                description_paragraphs.append(f"Reason: {reason}")

            alert = shutdown.get("alert")
            if alert:
                description_paragraphs.append(f"Read more at {alert}")

            event.add(
                "description",
                "\n\n".join(description_paragraphs),
            )

            # Handle dates (set end date to day after stop date to include the whole day in the event)
            start_date = datetime.strptime(shutdown["start_date"], "%Y-%m-%d").replace(tzinfo=EASTERN_TIME)
            stop_date = datetime.strptime(shutdown["stop_date"], "%Y-%m-%d").replace(tzinfo=EASTERN_TIME) + timedelta(
                days=1
            )
            event.add("dtstart", start_date.date())
            event.add("dtend", stop_date.date())

            event.add("color", line_color(line))

            cal.add_component(event)

    response = Response(body=cal.to_ical())
    response.headers["Content-Disposition"] = "attachment; filename=calendar.ics"
    response.headers["Content-Type"] = "text/calendar"
    # shutdowns.json only changes on deploy, and deploy.sh invalidates the API's CloudFront cache, so the edge can keep
    # the calendar for as long as CloudFront allows (s-maxage). Calendar clients still get a 12h max-age hint.
    response.headers["Cache-Control"] = "public, max-age=43200, s-maxage=31536000"
    return response

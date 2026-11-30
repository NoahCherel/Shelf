import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { parseWeather, SAMPLE_WEATHER, sunProgress, weatherCondition } from "../../providers/weather";
import { WeatherCard } from "./WeatherCard";
import weatherWidget from "../weather";
import weatherDetails from "../weather-details";
import weatherForecast from "../weather-forecast";
import todayAndForecast from "../today-and-forecast";
import weatherStatus from "../weather-status";
import hourlyWidget from "../hourly";
import sunriseSunset from "../sunrise-and-sunset";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

beforeEach(() => {
  useSettings.setState({ ...defaults(), weather: { city: "Dubai" } });
});

it("maps WMO codes to readable conditions and computes sun progress", () => {
  expect(weatherCondition(0)).toBe("Clear");
  expect(weatherCondition(63)).toBe("Rain");
  expect(weatherCondition(95)).toBe("Thunderstorm");

  expect(sunProgress("06:00", "18:00", new Date(2026, 9, 18, 12, 0))).toBeCloseTo(0.5, 2);
  expect(sunProgress("06:00", "18:00", new Date(2026, 9, 18, 4, 0))).toBe(0);
  expect(sunProgress("06:00", "18:00", new Date(2026, 9, 18, 22, 0))).toBe(1);
});

it("parses both minimal and enriched Open-Meteo payloads", () => {
  const minimal = parseWeather(
    {
      current: { temperature_2m: 22.4, weather_code: 1 },
      daily: { time: ["2026-10-18"], weather_code: [1], temperature_2m_max: [25.6], temperature_2m_min: [16.2] },
    },
    "Paris",
  );
  expect(minimal.temp).toBe(22);
  expect(minimal.condition).toBe("Mainly Clear");
  expect(minimal.days[0]).toMatchObject({ max: 26, min: 16 });

  const enriched = parseWeather(
    {
      current: {
        temperature_2m: 36,
        apparent_temperature: 38.2,
        relative_humidity_2m: 34,
        weather_code: 0,
        wind_speed_10m: 14.4,
        precipitation: 0.2,
        is_day: 1,
      },
      hourly: {
        time: ["2026-10-18T14:00", "2026-10-18T15:00"],
        temperature_2m: [36, 37],
        weather_code: [0, 1],
        precipitation_probability: [0, 10],
      },
      daily: {
        time: ["2026-10-18"],
        weather_code: [0],
        temperature_2m_max: [41],
        temperature_2m_min: [29],
        sunrise: ["2026-10-18T06:14"],
        sunset: ["2026-10-18T18:05"],
        uv_index_max: [8.4],
      },
    },
    "Dubai",
    new Date(2026, 9, 18, 14, 15),
  );
  expect(enriched.feelsLike).toBe(38);
  expect(enriched.windKmh).toBe(14);
  expect(enriched.sunrise).toBe("06:14");
  expect(enriched.hourly?.[0].label).toBe("Now");
  expect(enriched.hourly?.[1].label).toBe("15:00");
});

it("renders all 7 weather tiles cleanly", () => {
  for (const w of [weatherWidget, weatherDetails, weatherForecast, todayAndForecast, weatherStatus, hourlyWidget, sunriseSunset]) {
    const T = w.Tile;
    const { container, unmount } = render(<T data={SAMPLE_WEATHER} status="ready" preview />);
    expect(container.firstChild).toBeTruthy();
    unmount();
  }
  render(<hourlyWidget.Tile data={SAMPLE_WEATHER} status="ready" preview />);
  expect(screen.getByText("Now")).toBeTruthy();
});

it("WeatherCard shows details, error state, and saves a new city", () => {
  const { rerender } = render(<WeatherCard data={SAMPLE_WEATHER} status="ready" />);
  expect(screen.getByText("Dubai")).toBeTruthy();
  expect(screen.getByText("14 km/h")).toBeTruthy();
  expect(screen.getByText("Sunrise 06:14")).toBeTruthy();

  const input = screen.getByRole("textbox", { name: "Weather city" });
  fireEvent.change(input, { target: { value: "Tokyo" } });
  fireEvent.blur(input);
  expect(useSettings.getState().weather.city).toBe("Tokyo");

  rerender(<WeatherCard data={null} status="error" error={{ kind: "offline", message: "Offline" }} />);
  expect(screen.getByText("Offline")).toBeTruthy();
});

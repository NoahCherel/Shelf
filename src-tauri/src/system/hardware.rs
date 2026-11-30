//! Network throughput and temperature sensor readings.

use std::sync::Mutex;
use std::time::Instant;

use serde::Serialize;
use sysinfo::{Components, Networks};
use tauri::State;

use crate::util::lock;

pub struct HwMonitor {
    networks: Networks,
    components: Components,
    net_at: Instant,
    temp_at: Instant,
}

impl HwMonitor {
    pub fn new() -> Mutex<Self> {
        Mutex::new(Self {
            networks: Networks::new_with_refreshed_list(),
            // Empty on purpose: listing sensors starts COM as multithreaded (WMI), and on the main
            // thread that breaks the windows' drag-and-drop (OleInitialize -> RPC_E_CHANGED_MODE panic).
            components: Components::new(),
            net_at: Instant::now(),
            temp_at: Instant::now(),
        })
    }
}

#[derive(Serialize)]
pub struct NetworkStats {
    pub down_bps: u64,
    pub up_bps: u64,
    pub interface: String,
}

#[derive(Serialize, Clone)]
pub struct SensorReading {
    pub name: String,
    pub temp_c: f32,
    pub max_c: Option<f32>,
}

#[derive(Serialize)]
pub struct TemperatureStats {
    pub primary_c: Option<f32>,
    pub primary_name: String,
    pub sensors: Vec<SensorReading>,
}

pub fn rate_bps(bytes: u64, elapsed_secs: f64) -> u64 {
    if elapsed_secs <= 0.05 {
        return 0;
    }
    (bytes as f64 / elapsed_secs).round() as u64
}

pub fn pick_primary_sensor(sensors: &[SensorReading]) -> (Option<f32>, String) {
    if sensors.is_empty() {
        return (None, "CPU".to_string());
    }
    let cpu = sensors.iter().find(|s| {
        let lower = s.name.to_lowercase();
        lower.contains("cpu") || lower.contains("package") || lower.contains("tctl") || lower.contains("core")
    });
    let chosen = cpu.unwrap_or(&sensors[0]);
    (Some(chosen.temp_c), chosen.name.clone())
}

#[tauri::command(async)]
pub fn network_stats(hw: State<'_, Mutex<HwMonitor>>) -> NetworkStats {
    let mut hw = lock(&hw);
    let elapsed = hw.net_at.elapsed().as_secs_f64();
    if elapsed >= 0.4 {
        hw.networks.refresh(true);
        hw.net_at = Instant::now();
    }
    let mut total_rx = 0u64;
    let mut total_tx = 0u64;
    let mut best_name = String::from("Network");
    let mut best_bytes = 0u64;

    for (name, data) in hw.networks.iter() {
        let rx = data.received();
        let tx = data.transmitted();
        total_rx = total_rx.saturating_add(rx);
        total_tx = total_tx.saturating_add(tx);
        let sum = rx.saturating_add(tx);
        if sum > best_bytes {
            best_bytes = sum;
            best_name = name.clone();
        }
    }

    NetworkStats {
        down_bps: rate_bps(total_rx, elapsed),
        up_bps: rate_bps(total_tx, elapsed),
        interface: best_name,
    }
}

#[tauri::command(async)]
pub fn temperature_stats(hw: State<'_, Mutex<HwMonitor>>) -> TemperatureStats {
    let mut hw = lock(&hw);
    if hw.components.list().is_empty() || hw.temp_at.elapsed().as_secs_f64() >= 1.5 {
        hw.components.refresh(true);
        hw.temp_at = Instant::now();
    }
    let sensors: Vec<SensorReading> = hw
        .components
        .iter()
        .filter_map(|c| {
            let t = c.temperature()?;
            if !t.is_finite() || t <= 0.0 || t > 150.0 {
                return None;
            }
            Some(SensorReading {
                name: c.label().to_string(),
                temp_c: (t * 10.0).round() / 10.0,
                max_c: c.max().filter(|m| m.is_finite() && *m > 0.0).map(|m| (m * 10.0).round() / 10.0),
            })
        })
        .collect();
    let (primary_c, primary_name) = pick_primary_sensor(&sensors);
    TemperatureStats { primary_c, primary_name, sensors }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rate_computes_bytes_per_second_safely() {
        assert_eq!(rate_bps(2048, 2.0), 1024);
        assert_eq!(rate_bps(1000, 0.0), 0);
    }

    #[test]
    fn primary_sensor_prefers_cpu_over_other_sensors() {
        let sensors = vec![
            SensorReading { name: "NVMe Drive".into(), temp_c: 42.0, max_c: None },
            SensorReading { name: "CPU Package".into(), temp_c: 64.5, max_c: Some(70.0) },
        ];
        assert_eq!(pick_primary_sensor(&sensors), (Some(64.5), "CPU Package".into()));
        assert_eq!(pick_primary_sensor(&[]), (None, "CPU".into()));
    }
}

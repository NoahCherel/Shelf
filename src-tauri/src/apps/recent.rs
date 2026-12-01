//! Apps closed lately, kept after a divider on the dock to open again in a click, as on a Mac.

use std::sync::Mutex;

use serde::{Deserialize, Serialize};

use super::merge::{AppEntry, AppKind};
use crate::util::lock;

const MOST: usize = 3;
const STORE: &str = "recent-apps";

/// What it takes to show an app that's closed and start it again.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Recent {
    pub key: String,
    pub name: String,
    pub launch: String,
    pub icon_source: Option<String>,
}

#[derive(Default)]
pub struct Recents {
    /// Unpinned apps open at the last look, so their closing can be noticed.
    open: Vec<Recent>,
    /// Newest first.
    pub closed: Vec<Recent>,
}

impl Recents {
    /// Notes the unpinned apps that closed since the last look. True when the list changed.
    pub fn look(&mut self, entries: &[AppEntry]) -> bool {
        let open_now: Vec<Recent> = entries.iter().filter(|e| counts(e)).filter_map(recent_of).collect();
        let before = self.closed.clone();
        for gone in self.open.iter().filter(|o| !open_now.iter().any(|n| n.key == o.key)) {
            self.closed.retain(|c| c.key != gone.key);
            self.closed.insert(0, gone.clone());
        }
        // Open again, or pinned since: on the dock already.
        self.closed.retain(|c| !entries.iter().any(|e| e.key == c.key));
        self.closed.truncate(MOST);
        self.open = open_now;
        self.closed != before
    }
}

/// An app of its own (not a file, folder or group), not pinned, with a window: one that can close.
fn counts(e: &AppEntry) -> bool {
    e.kind == AppKind::App && !e.pinned && !e.windows.is_empty() && e.launch.is_some()
}

fn recent_of(e: &AppEntry) -> Option<Recent> {
    Some(Recent { key: e.key.clone(), name: e.name.clone(), launch: e.launch.clone()?, icon_source: e.icon_source.clone() })
}

static RECENTS: Mutex<Option<Recents>> = Mutex::new(None);

/// The dock's entries with the apps closed lately after them.
pub fn with_recent(mut entries: Vec<AppEntry>) -> Vec<AppEntry> {
    let mut guard = lock(&RECENTS);
    let recents = guard.get_or_insert_with(|| Recents {
        open: Vec::new(),
        closed: crate::store::load(STORE).and_then(|v| serde_json::from_value(v).ok()).unwrap_or_default(),
    });
    if recents.look(&entries) {
        if let Ok(value) = serde_json::to_value(&recents.closed) {
            let _ = crate::store::save(STORE, &value);
        }
    }
    entries.extend(recents.closed.iter().map(|r| AppEntry {
        key: r.key.clone(),
        name: r.name.clone(),
        launch: Some(r.launch.clone()),
        icon_source: r.icon_source.clone(),
        recent: true,
        ..Default::default()
    }));
    entries
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::apps::merge::AppWindow;

    fn app(key: &str, pinned: bool, open: bool) -> AppEntry {
        AppEntry {
            key: key.into(),
            name: key.into(),
            pinned,
            windows: if open { vec![AppWindow { hwnd: 1, title: key.into() }] } else { Vec::new() },
            launch: Some(format!(r"C:\{key}.exe")),
            ..Default::default()
        }
    }

    #[test]
    fn an_unpinned_app_that_closes_becomes_recent_newest_first_three_at_most() {
        let mut r = Recents::default();
        r.look(&[app("a", false, true), app("b", false, true), app("c", false, true), app("d", false, true), app("pin", true, true)]);
        assert!(r.closed.is_empty(), "nothing has closed yet");
        assert!(r.look(&[app("pin", true, true)]));
        assert_eq!(r.closed.len(), 3, "three at most");
        assert!(r.closed.iter().all(|c| c.key != "pin"), "a pinned app is on the dock anyway");
        r.look(&[app("pin", true, true), app("e", false, true)]);
        r.look(&[app("pin", true, true)]);
        assert_eq!(r.closed[0].key, "e", "the newest comes first");
    }

    #[test]
    fn an_app_opened_again_or_pinned_leaves_the_recent_ones() {
        let mut r = Recents::default();
        r.look(&[app("a", false, true)]);
        r.look(&[]);
        assert_eq!(r.closed.len(), 1);
        r.look(&[app("a", false, true)]);
        assert!(r.closed.is_empty(), "open again: it's among the open apps");
        r.look(&[]);
        r.look(&[app("a", true, false)]);
        assert!(r.closed.is_empty(), "pinned since");
    }
}

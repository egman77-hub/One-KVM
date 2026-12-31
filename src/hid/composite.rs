//! Composite HID backend: splits events across two backends.
//!
//! Used by the `split` backend type for dual-port KVM hardware (e.g. 9116U)
//! whose KB and MS ports each only accept a single-function HID device:
//! keyboard + consumer go to the OTG gadget (KB port), mouse goes to CH9329
//! serial (MS port).

use std::sync::Arc;

use async_trait::async_trait;
use tokio::sync::watch;

use super::backend::{HidBackend, HidBackendRuntimeSnapshot};
use super::types::{ConsumerEvent, KeyboardEvent, MouseEvent};
use crate::config::{Ch9329DescriptorConfig, Ch9329DescriptorState};
use crate::error::Result;
use crate::events::LedState;

pub struct CompositeBackend {
    keyboard: Arc<dyn HidBackend>,
    mouse: Arc<dyn HidBackend>,
}

impl CompositeBackend {
    pub fn new(keyboard: Arc<dyn HidBackend>, mouse: Arc<dyn HidBackend>) -> Self {
        Self { keyboard, mouse }
    }
}

#[async_trait]
impl HidBackend for CompositeBackend {
    async fn init(&self) -> Result<()> {
        // Keyboard first: OTG gadget presence is the more fragile leg.
        self.keyboard.init().await?;
        self.mouse.init().await?;
        Ok(())
    }

    async fn send_keyboard(&self, event: KeyboardEvent) -> Result<()> {
        self.keyboard.send_keyboard(event).await
    }

    async fn send_mouse(&self, event: MouseEvent) -> Result<()> {
        self.mouse.send_mouse(event).await
    }

    async fn send_consumer(&self, event: ConsumerEvent) -> Result<()> {
        self.keyboard.send_consumer(event).await
    }

    async fn apply_ch9329_descriptor(
        &self,
        descriptor: &Ch9329DescriptorConfig,
    ) -> Result<Ch9329DescriptorState> {
        self.mouse.apply_ch9329_descriptor(descriptor).await
    }

    async fn read_ch9329_descriptor(&self) -> Result<Ch9329DescriptorState> {
        self.mouse.read_ch9329_descriptor().await
    }

    async fn reset(&self) -> Result<()> {
        // Reset both legs; report the first failure but always try both.
        let kb = self.keyboard.reset().await;
        let ms = self.mouse.reset().await;
        kb.and(ms)
    }

    async fn prepare_rebuild(&self) -> Result<()> {
        let a = self.keyboard.prepare_rebuild().await;
        let b = self.mouse.prepare_rebuild().await;
        a.and(b)
    }

    async fn shutdown(&self) -> Result<()> {
        let a = self.keyboard.shutdown().await;
        let b = self.mouse.shutdown().await;
        a.and(b)
    }

    fn runtime_snapshot(&self) -> HidBackendRuntimeSnapshot {
        let kb = self.keyboard.runtime_snapshot();
        let ms = self.mouse.runtime_snapshot();
        let mut led = LedState::default();
        led.num_lock = kb.led_state.num_lock || ms.led_state.num_lock;
        led.caps_lock = kb.led_state.caps_lock || ms.led_state.caps_lock;
        led.scroll_lock = kb.led_state.scroll_lock || ms.led_state.scroll_lock;
        HidBackendRuntimeSnapshot {
            initialized: kb.initialized && ms.initialized,
            online: kb.online && ms.online,
            supports_absolute_mouse: ms.supports_absolute_mouse,
            keyboard_leds_enabled: kb.keyboard_leds_enabled || ms.keyboard_leds_enabled,
            led_state: led,
            screen_resolution: ms.screen_resolution.or(kb.screen_resolution),
            // Prefer reporting whichever leg last recorded an error.
            device: kb.device.or_else(|| ms.device.clone()),
            error: kb.error.or_else(|| ms.error.clone()),
            error_code: kb.error_code.or_else(|| ms.error_code.clone()),
        }
    }

    fn subscribe_runtime(&self) -> watch::Receiver<()> {
        // Merge both legs' runtime watchers into one stream. Must be called
        // from within a tokio runtime (the HID controller's runtime worker
        // is the only consumer and always is).
        let mut kb = self.keyboard.subscribe_runtime();
        let mut ms = self.mouse.subscribe_runtime();
        let (tx, rx) = watch::channel(());
        tokio::spawn(async move {
            loop {
                tokio::select! {
                    r = kb.changed() => if r.is_err() { return; },
                    r = ms.changed() => if r.is_err() { return; },
                }
                if tx.send(()).is_err() {
                    return;
                }
            }
        });
        rx
    }

    fn set_screen_resolution(&self, width: u32, height: u32) {
        self.keyboard.set_screen_resolution(width, height);
        self.mouse.set_screen_resolution(width, height);
    }
}

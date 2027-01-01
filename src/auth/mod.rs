pub mod middleware;
mod password;
mod session;
mod two_factor;
mod user;

pub use middleware::{auth_middleware, SESSION_COOKIE};
pub use password::{hash_password, verify_password};
pub use session::{Session, SessionStore};

/// Application close code sent to WebSocket clients whose session ended while
/// they were connected. Without it the browser only sees a dead socket (1006)
/// and keeps retrying, so the console looks frozen with no hint why.
pub const WS_CLOSE_SESSION_ENDED: u16 = 4401;
/// Reason string that goes with [`WS_CLOSE_SESSION_ENDED`].
pub const WS_CLOSE_SESSION_ENDED_REASON: &str = "session expired";
pub use two_factor::{server_time_unix_ms, ChallengeInfo, EnrollmentInfo, TwoFactorService};
pub use user::{User, UserStore};

#![warn(clippy::disallowed_types)]

//! Manufacturing project workspace, file registry, task state, and evidence APIs.

pub mod error;
pub mod routes;
pub mod service;
pub mod state;

pub use routes::manufacturing_routes;
pub use service::ManufacturingService;
pub use state::ManufacturingRouterState;

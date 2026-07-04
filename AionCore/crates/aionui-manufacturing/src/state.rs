use std::sync::Arc;

use crate::service::ManufacturingService;

#[derive(Clone)]
pub struct ManufacturingRouterState {
    pub service: Arc<ManufacturingService>,
}

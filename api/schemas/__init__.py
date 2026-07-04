"""Schema package for request/response models."""

from api.schemas.admin import (
    ApiKeyRecord,
    ApiKeyListResponse,
    ApproveKeyRequest,
    RejectKeyRequest,
    UpdateLimitsRequest,
    GenerateMessageRequest,
    GenerateMessageResponse,
    AdminStatsResponse,
)
from api.schemas.common import LineCode
from api.schemas.dmrc import (
    StationDetails,
    StationSearchResponse,
    LineStations,
    Notification,
    JourneyFareWithRoute,
    FirstLastTrainResponse,
    CompleteJourneyPlan,
)
from api.schemas.map_assets import MapAsset, MapAssetByFormatResponse
from api.schemas.nmrc import NmrcStation, NmrcJourneyPlan

__all__ = [
    "ApiKeyRecord",
    "ApiKeyListResponse",
    "ApproveKeyRequest",
    "RejectKeyRequest",
    "UpdateLimitsRequest",
    "GenerateMessageRequest",
    "GenerateMessageResponse",
    "AdminStatsResponse",
    "LineCode",
    "StationDetails",
    "StationSearchResponse",
    "LineStations",
    "Notification",
    "JourneyFareWithRoute",
    "FirstLastTrainResponse",
    "CompleteJourneyPlan",
    "MapAsset",
    "MapAssetByFormatResponse",
    "NmrcStation",
    "NmrcJourneyPlan",
]

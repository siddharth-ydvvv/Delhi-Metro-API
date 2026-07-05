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
from api.schemas.dmrc import (
    StationDetail,
    StationSearchResult,
    StationByLineItem,
    PassengerNotification,
    JourneyFareWithRoute,
    FirstLastTrainResponse,
    JourneyPlan,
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
    "StationDetail",
    "StationSearchResult",
    "StationByLineItem",
    "PassengerNotification",
    "JourneyFareWithRoute",
    "FirstLastTrainResponse",
    "JourneyPlan",
    "MapAsset",
    "MapAssetByFormatResponse",
    "NmrcStation",
    "NmrcJourneyPlan",
]

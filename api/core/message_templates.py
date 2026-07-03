"""Template-based message generator for admin actions.

Replaces the Gemini AI integration with deterministic, customizable
templates.  Messages are assembled from fragments based on the action
type and the developer's use case.

No external API calls, no latency, no cost — just string templates.
"""

from __future__ import annotations

import random


# ---------------------------------------------------------------------------
# Approval templates
# ---------------------------------------------------------------------------

_APPROVAL_OPENERS = [
    "Welcome aboard, {name}!",
    "Great news, {name}!",
    "Congratulations, {name}!",
    "Hello {name} — your request has been approved!",
    "We're happy to grant you access, {name}.",
]

_APPROVAL_BODIES = [
    'Your API key for "{usecase}" is now active.',
    'Your access request for "{usecase}" has been approved and your key is ready to use.',
    'We\'ve reviewed your use case ("{usecase}") and your API key is now live.',
    'Your API key has been activated for your project: "{usecase}".',
]

_APPROVAL_CLOSERS = [
    "Check the docs at /docs for endpoint references and rate limits.",
    "Refer to the API documentation for usage guidelines and examples.",
    "Happy building! Reach out if you need higher rate limits.",
    "Welcome to the Metro Route API developer community.",
]

# ---------------------------------------------------------------------------
# Rejection templates
# ---------------------------------------------------------------------------

_REJECTION_OPENERS = [
    "Hi {name},",
    "Hello {name},",
    "Dear {name},",
]

_REJECTION_BODIES = [
    'After reviewing your request for "{usecase}", we are unable to grant API access at this time.',
    'We appreciate your interest, but your use case ("{usecase}") does not meet our current access criteria.',
    'Unfortunately, we cannot approve API access for "{usecase}" at this time.',
]

_REJECTION_CLOSERS = [
    "You may reapply with additional details about your project.",
    "Feel free to submit a new request with more context about your use case.",
    "If you believe this was in error, please contact the API administrator.",
]

# ---------------------------------------------------------------------------
# Rate limit decrease templates
# ---------------------------------------------------------------------------

_LIMIT_DECREASE_OPENERS = [
    "Hi {name},",
    "Hello {name},",
    "Notice for {name}:",
]

_LIMIT_DECREASE_BODIES = [
    'Your API request limit has been adjusted due to usage patterns related to "{usecase}".',
    'We\'ve reduced your rate limit based on observed activity for "{usecase}".',
    'Your API rate limit has been decreased following a review of your usage for "{usecase}".',
]

_LIMIT_DECREASE_CLOSERS = [
    "Contact the API administrator if you need to discuss your limits.",
    "You can request a limit review through the admin panel.",
    "This change ensures fair access for all API users.",
]

# ---------------------------------------------------------------------------
# Revocation templates
# ---------------------------------------------------------------------------

_REVOCATION_OPENERS = [
    "Hi {name},",
    "Notice for {name}:",
]

_REVOCATION_BODIES = [
    'Your API key for "{usecase}" has been revoked.',
    'Access to the Metro Route API for your project ("{usecase}") has been revoked.',
]

_REVOCATION_CLOSERS = [
    "If you believe this was in error, please contact the API administrator.",
    "You may request a new API key through the admin panel.",
]


# ---------------------------------------------------------------------------
# Generator
# ---------------------------------------------------------------------------


def generate_message(
    *,
    name: str = "Developer",
    usecase: str = "API access",
    action: str,
) -> str:
    """Generate a template-based message for an admin action.

    Parameters
    ----------
    name:
        Developer's name.
    usecase:
        The stated use case from the key request.
    action:
        One of ``"approve"``, ``"reject"``, ``"decrease_limit"``,
        or ``"revoke"``.

    Returns
    -------
    A formatted message string.
    """

    templates = {
        "approve": (_APPROVAL_OPENERS, _APPROVAL_BODIES, _APPROVAL_CLOSERS),
        "reject": (_REJECTION_OPENERS, _REJECTION_BODIES, _REJECTION_CLOSERS),
        "decrease_limit": (
            _LIMIT_DECREASE_OPENERS,
            _LIMIT_DECREASE_BODIES,
            _LIMIT_DECREASE_CLOSERS,
        ),
        "revoke": (_REVOCATION_OPENERS, _REVOCATION_BODIES, _REVOCATION_CLOSERS),
    }

    if action not in templates:
        return (
            f"Action '{action}' is not recognized. "
            f"Valid actions: {', '.join(templates.keys())}."
        )

    openers, bodies, closers = templates[action]

    opener = random.choice(openers).format(name=name, usecase=usecase)
    body = random.choice(bodies).format(name=name, usecase=usecase)
    closer = random.choice(closers).format(name=name, usecase=usecase)

    return f"{opener} {body} {closer}"

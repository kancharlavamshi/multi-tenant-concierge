import json

from openai import AsyncOpenAI

from .config import settings

_client = AsyncOpenAI(api_key=settings.openai_api_key)


async def complete(model: str, system: str, messages: list[dict], max_tokens: int = 500) -> str:
    resp = await _client.chat.completions.create(
        model=model,
        messages=[{"role": "system", "content": system}, *messages],
        max_completion_tokens=max_tokens,
    )
    return resp.choices[0].message.content or ""


async def call_with_tool(
    model: str, system: str, messages: list[dict], tool: dict, max_tokens: int = 500
) -> dict:
    """Forces the model to respond via a single structured tool call and
    returns its input dict -- used for routing decisions and slot
    extraction, where we want JSON, not prose.

    `tool` is the provider-agnostic {name, description, input_schema}
    shape used throughout app/graph/* -- translated to OpenAI's function-
    tool format here, so swapping providers again only touches this file.
    """
    openai_tool = {
        "type": "function",
        "function": {
            "name": tool["name"],
            "description": tool["description"],
            "parameters": tool["input_schema"],
        },
    }
    resp = await _client.chat.completions.create(
        model=model,
        messages=[{"role": "system", "content": system}, *messages],
        tools=[openai_tool],
        tool_choice={"type": "function", "function": {"name": tool["name"]}},
        max_completion_tokens=max_tokens,
    )
    message = resp.choices[0].message
    if message.tool_calls:
        return json.loads(message.tool_calls[0].function.arguments)
    return {}


def as_json(obj: dict) -> str:
    return json.dumps(obj, ensure_ascii=False)

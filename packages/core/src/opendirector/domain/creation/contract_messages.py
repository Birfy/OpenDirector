import re
from uuid import UUID

CONTRACT_MESSAGES = {
    'version_required': (
        'expectedVersions 缺少本命令修改对象的当前版本。请读取每个对象的当前版本（query object.get --object-id ID），'
        '并一次全部提供：expectedVersions += [{entries}]；CLI：{options}',
        'expectedVersions missing current versions for objects this command changes. '
        'Read each current revision (query object.get --object-id ID) and send all of them: '
        'expectedVersions += [{entries}]; CLI: {options}',
    ),
}


def _pattern(template: str) -> re.Pattern:
    parts = re.split(r'\{(\w+)\}', template)
    return re.compile(''.join(re.escape(part) if index % 2 == 0 else f'(?P<{part}>.*?)'
                              for index, part in enumerate(parts)), re.DOTALL)


_PATTERNS = {code: _pattern(texts[1]) for code, texts in CONTRACT_MESSAGES.items()}


def contract_text(code: str, **fields: object) -> str:
    return CONTRACT_MESSAGES[code][1].format(**fields)


def contract_message(code: str | None, language: str | None, message: str) -> str | None:
    pattern = _PATTERNS.get(code or '')
    match = pattern.fullmatch(message) if pattern else None
    if match is None:
        return None
    primary = (language or '').strip().split(',', 1)[0].split(';', 1)[0].strip().lower()
    if primary and not primary.startswith('zh'):
        return message
    return CONTRACT_MESSAGES[code][0].format(**match.groupdict())


def version_required_message(
    missing: list[tuple[str, UUID]],
    known: dict[tuple[str, UUID], int] | None = None,
) -> str:
    entries, options = [], []
    for kind, identity in dict.fromkeys(missing):
        revision = (known or {}).get((kind, identity))
        entries.append(f'{{"objectType":"{kind}","id":"{identity}","revision":{revision or "REVISION"}}}')
        options.append(f'--expected-version {kind}:{identity}:{revision or "REVISION"}')
    return contract_text('version_required', entries=', '.join(entries), options=' '.join(options))
